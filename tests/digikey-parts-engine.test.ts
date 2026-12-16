import { afterEach, describe, expect, it } from "bun:test"
import { DigiKeyPartsEngine, digikeyCache } from "../lib/digikey-parts-engine"

afterEach(() => digikeyCache.clear())

describe("DigiKeyPartsEngine", () => {
  it("maps resistor constraints to the compatible DigiKey category route", async () => {
    const requests: URL[] = []
    const engine = new DigiKeyPartsEngine({
      apiBaseUrl: "https://digikey.example.test",
      platformFetch: async (input) => {
        requests.push(new URL(String(input)))
        return new Response(
          JSON.stringify({
            resistors: [
              {
                digikey_product_number: "LOW-STOCK-ND",
                mfr: "LOW",
                stock: 10,
              },
              {
                digikey_product_number: "HIGH-STOCK-ND",
                mfr: "HIGH",
                stock: 1000,
                normally_stocking: true,
              },
            ],
          }),
          { status: 200 },
        )
      },
    })

    const result = await engine.findPart({
      sourceComponent: {
        type: "source_component",
        source_component_id: "source_component_0",
        name: "R1",
        ftype: "simple_resistor",
        resistance: 10_000,
      },
      footprinterString: "0402",
    })

    expect(result).toEqual({
      digikey: ["HIGH-STOCK-ND", "LOW-STOCK-ND"],
    })
    expect(requests).toHaveLength(1)
    const request = requests[0]
    if (!request) throw new Error("Expected one DigiKey search request")
    expect(request.pathname).toBe("/resistors/list")
    expect(request.searchParams.get("resistance")).toBe("10000")
    expect(request.searchParams.get("package")).toBe("0402")
    expect(request.searchParams.get("json")).toBe("true")
  })

  it("caches identical lookups in-process", async () => {
    let calls = 0
    const engine = new DigiKeyPartsEngine({
      apiBaseUrl: "https://digikey.example.test",
      platformFetch: async () => {
        calls += 1
        return new Response(JSON.stringify({ leds: [] }), { status: 200 })
      },
    })
    const params = {
      sourceComponent: {
        type: "source_component" as const,
        source_component_id: "source_component_0",
        name: "D1",
        ftype: "simple_led" as const,
        color: "red",
      },
      footprinterString: "0603",
    }

    await engine.findPart(params)
    await engine.findPart(params)
    expect(calls).toBe(1)
  })

  it("formats numeric Farad capacitances into SI distributor units for /capacitors/list", async () => {
    const requests: URL[] = []
    const engine = new DigiKeyPartsEngine({
      apiBaseUrl: "https://digikey.example.test",
      platformFetch: async (input) => {
        requests.push(new URL(String(input)))
        return new Response(
          JSON.stringify({
            capacitors: [
              {
                digikey_product_number: "CAP-0402-ND",
                mfr: "MURATA",
                stock: 5000,
                normally_stocking: true,
              },
            ],
          }),
          { status: 200 },
        )
      },
    })

    const cases: Array<[number, string]> = [
      [2.2e-11, "22pF"],
      [4.7e-9, "4.7nF"],
      [1e-7, "0.1uF"],
      [0.000001, "1uF"],
      [1, "1F"],
    ]

    for (const [capacitance, expectedParam] of cases) {
      requests.length = 0
      const result = await engine.findPart({
        sourceComponent: {
          type: "source_component",
          source_component_id: `cap_${expectedParam}`,
          name: "C1",
          ftype: "simple_capacitor",
          capacitance,
        },
        footprinterString: "0402",
      })

      expect(result).toEqual({ digikey: ["CAP-0402-ND"] })
      expect(requests).toHaveLength(1)
      expect(requests[0]?.pathname).toBe("/capacitors/list")
      expect(requests[0]?.searchParams.get("capacitance")).toBe(expectedParam)
      expect(requests[0]?.searchParams.get("package")).toBe("0402")
    }
  })
})
