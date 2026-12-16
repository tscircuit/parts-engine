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
  it("formats numeric Ohm max_resistance into SI distributor units for /potentiometers/list", async () => {
    const requests: URL[] = []
    const engine = new DigiKeyPartsEngine({
      apiBaseUrl: "https://digikey.example.test",
      platformFetch: async (input) => {
        requests.push(new URL(String(input)))
        return new Response(
          JSON.stringify({
            potentiometers: [
              {
                digikey_product_number: "POT-10K-ND",
                mfr: "BOURNS",
                stock: 1200,
                normally_stocking: true,
              },
            ],
          }),
          { status: 200 },
        )
      },
    })

    const cases: Array<[number, string]> = [
      [500, "500"],
      [4700, "4.7k"],
      [10_000, "10k"],
      [22_000, "22k"],
      [1_000_000, "1M"],
    ]

    for (const [max_resistance, expectedParam] of cases) {
      requests.length = 0
      const result = await engine.findPart({
        sourceComponent: {
          type: "source_component",
          source_component_id: `pot_${expectedParam}`,
          name: "VR1",
          ftype: "simple_potentiometer",
          max_resistance,
        },
        footprinterString: "soic8",
      })

      expect(result).toEqual({ digikey: ["POT-10K-ND"] })
      expect(requests).toHaveLength(1)
      expect(requests[0]?.pathname).toBe("/potentiometers/list")
      expect(requests[0]?.searchParams.get("resistance")).toBe(expectedParam)
      expect(requests[0]?.searchParams.get("package")).toBe("soic8")
    }
  })
})
