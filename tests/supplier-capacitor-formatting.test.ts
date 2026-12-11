import { afterEach, describe, expect, it } from "bun:test"
import { DigiKeyPartsEngine, digikeyCache } from "../lib/digikey-parts-engine"
import { formatSupplierCapacitance } from "../lib/format-supplier-capacitance"
import { MouserPartsEngine, mouserCache } from "../lib/mouser-parts-engine"

afterEach(() => {
  digikeyCache.clear()
  mouserCache.clear()
})

describe("formatSupplierCapacitance", () => {
  it("converts Farad floats into pF, nF, uF, and F strings without scientific notation", () => {
    expect(formatSupplierCapacitance(2.2e-11)).toBe("22pF")
    expect(formatSupplierCapacitance(4.7e-10)).toBe("470pF")
    expect(formatSupplierCapacitance(1e-9)).toBe("1nF")
    expect(formatSupplierCapacitance(1e-8)).toBe("10nF")
    expect(formatSupplierCapacitance(4.7e-8)).toBe("47nF")
    expect(formatSupplierCapacitance(1e-7)).toBe("0.1uF")
    expect(formatSupplierCapacitance(1e-6)).toBe("1uF")
    expect(formatSupplierCapacitance(4.7e-6)).toBe("4.7uF")
    expect(formatSupplierCapacitance(1)).toBe("1F")
    expect(formatSupplierCapacitance(undefined)).toBeUndefined()
  })
})

for (const { supplier, Engine, partField } of [
  {
    supplier: "digikey",
    Engine: DigiKeyPartsEngine,
    partField: "digikey_product_number",
  },
  {
    supplier: "mouser",
    Engine: MouserPartsEngine,
    partField: "mouser_product_number",
  },
] as const) {
  describe(`${supplier} capacitor SI query formatting`, () => {
    it("sends SI-formatted capacitance instead of raw float / scientific notation", async () => {
      const requestedCapacitances: (string | null)[] = []
      const engine = new Engine({
        apiBaseUrl: `https://${supplier}.example.test`,
        platformFetch: async (input) => {
          const requestUrl = new URL(String(input))
          const requestedCap = requestUrl.searchParams.get("capacitance")
          requestedCapacitances.push(requestedCap)

          // Reproduce real digikeysearch / mousersearch behavior where scientific
          // strings like '1e-7' or '2.2e-11' return 0 catalog rows
          const matchesCatalog =
            requestedCap === "0.1uF" ||
            requestedCap === "22pF" ||
            requestedCap === "10nF" ||
            requestedCap === "1uF"

          return new Response(
            JSON.stringify({
              capacitors: matchesCatalog
                ? [{ [partField]: `${supplier.toUpperCase()}-${requestedCap}` }]
                : [],
            }),
            { status: 200 },
          )
        },
      })

      for (const [capacitance, expectedLabel] of [
        [2.2e-11, "22pF"],
        [1e-8, "10nF"],
        [1e-7, "0.1uF"],
        [1e-6, "1uF"],
      ] as const) {
        const found = await engine.findPart({
          sourceComponent: {
            type: "source_component",
            source_component_id: "source_component_0",
            name: "C1",
            ftype: "simple_capacitor",
            capacitance,
          },
          footprinterString: "0402",
        })
        expect(found).toEqual({
          [supplier]: [`${supplier.toUpperCase()}-${expectedLabel}`],
        })
      }

      expect(requestedCapacitances).toEqual(["22pF", "10nF", "0.1uF", "1uF"])
    })
  })
}
