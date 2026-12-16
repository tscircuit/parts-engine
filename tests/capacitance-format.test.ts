import { expect, test } from "bun:test"
import { DigiKeyPartsEngine } from "../lib/digikey-parts-engine"
import { MouserPartsEngine } from "../lib/mouser-parts-engine"

const capacitor = (capacitance: number) => ({
  sourceComponent: {
    type: "source_component" as const,
    source_component_id: "source_component_0",
    name: "C1",
    ftype: "simple_capacitor" as const,
    capacitance,
  },
  footprinterString: "0402",
})

const requestFor = async (engine: any, capacitance: number): Promise<URL> => {
  const requests: URL[] = []
  ;(engine as any).platformFetch = async (input: any) => {
    requests.push(new URL(String(input)))
    return new Response(JSON.stringify({ capacitors: [] }), { status: 200 })
  }
  await engine.findPart(capacitor(capacitance))
  const request = requests[0]
  if (!request) throw new Error("Expected one capacitor search request")
  return request
}

test("DigiKey gets SI capacitance units instead of raw farads", async () => {
  const engine = new DigiKeyPartsEngine({
    apiBaseUrl: "https://digikey.example.test",
  })
  expect(
    (await requestFor(engine, 2.2e-11)).searchParams.get("capacitance"),
  ).toBe("22pF")
  expect((await requestFor(engine, 1e-7)).searchParams.get("capacitance")).toBe(
    "0.1uF",
  )
  expect((await requestFor(engine, 1e-6)).searchParams.get("capacitance")).toBe(
    "1uF",
  )
})

test("Mouser gets SI capacitance units instead of raw farads", async () => {
  const engine = new MouserPartsEngine({
    apiBaseUrl: "https://mouser.example.test",
  })
  expect(
    (await requestFor(engine, 2.2e-11)).searchParams.get("capacitance"),
  ).toBe("22pF")
  expect((await requestFor(engine, 1e-7)).searchParams.get("capacitance")).toBe(
    "0.1uF",
  )
  expect((await requestFor(engine, 1e-6)).searchParams.get("capacitance")).toBe(
    "1uF",
  )
})
