import { afterEach, beforeEach, describe, expect, test } from "bun:test"
import type { AnySourceComponent } from "circuit-json"
import {
  JlcPcbPartsEngine,
  cache,
  jlcPartsEngine,
} from "../lib/jlc-parts-engine"

const originalFetch = globalThis.fetch

const sampleResistor: AnySourceComponent = {
  type: "source_component",
  ftype: "simple_resistor",
  resistance: 10000,
  source_component_id: "source_component_0",
  name: "R1",
}

describe("invalid jlcsearch payloads", () => {
  beforeEach(() => {
    cache.clear()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  test("rejects HTML/non-JSON payloads with a clear jlcsearch error and does not poison cache", async () => {
    let calls = 0
    const engine = new JlcPcbPartsEngine({
      platformFetch: async () => {
        calls += 1
        if (calls === 1) {
          return new Response("<html><body>502 Bad Gateway</body></html>", {
            status: 200,
            headers: { "content-type": "text/html" },
          })
        }
        return Response.json({ resistors: [{ lcsc: "1234" }] })
      },
    })

    await expect(
      engine.findPart({
        sourceComponent: sampleResistor,
        footprinterString: "0603",
      }),
    ).rejects.toThrow(/Invalid JSON payload from jlcsearch/)

    const recovered = await engine.findPart({
      sourceComponent: sampleResistor,
      footprinterString: "0603",
    })
    expect(recovered).toEqual({ jlcpcb: ["C1234"] })
    expect(calls).toBe(2)
  })

  test("rejects non-OK HTTP responses from jlcsearch with status details and does not poison cache", async () => {
    let calls = 0
    const engine = new JlcPcbPartsEngine({
      platformFetch: async () => {
        calls += 1
        if (calls === 1) {
          return new Response("Service Unavailable", {
            status: 503,
            statusText: "Service Unavailable",
          })
        }
        return Response.json({ resistors: [{ lcsc: "2345" }] })
      },
    })

    await expect(
      engine.findPart({
        sourceComponent: sampleResistor,
        footprinterString: "0402",
      }),
    ).rejects.toThrow(/jlcsearch request failed \(503/)

    const recovered = await engine.findPart({
      sourceComponent: sampleResistor,
      footprinterString: "0402",
    })
    expect(recovered).toEqual({ jlcpcb: ["C2345"] })
    expect(calls).toBe(2)
  })

  test("rejects non-object JSON payloads and error-envelope payloads without caching them", async () => {
    const invalidPayloads: Array<{ body: unknown; expected: RegExp }> = [
      { body: null, expected: /Invalid payload from jlcsearch/ },
      { body: "not-an-object", expected: /Invalid payload from jlcsearch/ },
      { body: [1, 2, 3], expected: /Invalid payload from jlcsearch/ },
      {
        body: { error: "Database temporarily unavailable" },
        expected: /Database temporarily unavailable/,
      },
      {
        body: { resistors: "not-an-array" },
        expected: /expected "resistors" to be an array/,
      },
    ]

    for (const [index, testCase] of invalidPayloads.entries()) {
      let calls = 0
      const engine = new JlcPcbPartsEngine({
        platformFetch: async () => {
          calls += 1
          if (calls === 1) {
            return Response.json(testCase.body)
          }
          return Response.json({ resistors: [{ lcsc: `${3000 + index}` }] })
        },
      })

      await expect(
        engine.findPart({
          sourceComponent: {
            ...sampleResistor,
            resistance: 1000 + index,
          },
          footprinterString: "0603",
        }),
      ).rejects.toThrow(testCase.expected)

      const recovered = await engine.findPart({
        sourceComponent: {
          ...sampleResistor,
          resistance: 1000 + index,
        },
        footprinterString: "0603",
      })
      expect(recovered).toEqual({ jlcpcb: [`C${3000 + index}`] })
      expect(calls).toBe(2)
    }
  })

  test("skips malformed part entries missing lcsc instead of crashing or emitting Cundefined", async () => {
    globalThis.fetch = (async () =>
      Response.json({
        resistors: [
          null,
          "bad-entry",
          { is_basic: true },
          { lcsc: "" },
          { lcsc: null },
          { lcsc: "9876", is_basic: true },
          { lcsc: 5432 },
        ],
      })) as unknown as typeof fetch

    const result = await jlcPartsEngine.findPart({
      sourceComponent: sampleResistor,
      footprinterString: "0805",
    })

    expect(result).toEqual({ jlcpcb: ["C9876", "C5432"] })
  })

  test("fetchPartAvailability returns unknown availability on malformed JSON 200 payload", async () => {
    const engine = new JlcPcbPartsEngine({
      platformFetch: async () =>
        new Response("<html>unexpected proxy page</html>", {
          status: 200,
          headers: { "content-type": "text/html" },
        }),
    })

    const availability = await engine.fetchPartAvailability({
      supplierName: "jlcpcb",
      supplierPartNumber: "C1525",
    })

    expect(availability).toMatchObject({
      stock: null,
      price: null,
      currency: null,
    })
  })
})
