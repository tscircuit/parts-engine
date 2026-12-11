import { afterEach, expect, test } from "bun:test"
import type { PartsEngine } from "@tscircuit/props"
import { DigiKeyPartsEngine, digikeyCache } from "../lib/digikey-parts-engine"
import { MouserPartsEngine, mouserCache } from "../lib/mouser-parts-engine"

const findLed = (engine: PartsEngine, color?: "red" | "green") =>
  engine.findPart({
    sourceComponent: {
      type: "source_component",
      source_component_id: "source_component_0",
      name: "D1",
      ftype: "simple_led",
      color,
    },
    footprinterString: "0603",
  })

afterEach(() => {
  digikeyCache.clear()
  mouserCache.clear()
})

for (const { supplier, Engine } of [
  { supplier: "digikey", Engine: DigiKeyPartsEngine },
  { supplier: "mouser", Engine: MouserPartsEngine },
] as const) {
  test(`${supplier} selects the requested LED color and caches colors separately`, async () => {
    const requests: URL[] = []
    const engine = new Engine({
      apiBaseUrl: `https://${supplier}.example.test`,
      platformFetch: async (input) => {
        const url = new URL(String(input))
        requests.push(url)
        // Unfiltered catalog results prefer the more highly stocked red LED.
        const catalog = [
          { color: "red", stock: 100, partNumber: "RED-0603" },
          { color: "green", stock: 10, partNumber: "GREEN-0603" },
        ]
        const color = url.searchParams.get("color")
        return Response.json({
          leds: catalog
            .filter((part) => !color || part.color === color)
            .map((part) => ({
              [`${supplier}_product_number`]: part.partNumber,
              stock: part.stock,
            })),
        })
      },
    })
    expect(await findLed(engine, "green")).toEqual({
      [supplier]: ["GREEN-0603"],
    })
    expect(await findLed(engine, "red")).toEqual({ [supplier]: ["RED-0603"] })
    expect(await findLed(engine, "green")).toEqual({
      [supplier]: ["GREEN-0603"],
    })
    expect(requests).toHaveLength(2)
    expect(requests.map((url) => url.searchParams.get("color"))).toEqual([
      "green",
      "red",
    ])
    expect(
      requests.every((url) => url.searchParams.get("package") === "0603"),
    ).toBe(true)
    expect(await findLed(engine)).toEqual({
      [supplier]: ["RED-0603", "GREEN-0603"],
    })
    expect(requests).toHaveLength(3)
    expect(requests[2]?.searchParams.has("color")).toBe(false)
  })
}
