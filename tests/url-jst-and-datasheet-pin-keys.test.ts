import { afterEach, describe, expect, test } from "bun:test"
import { convertDatasheetToCircuitJson } from "../lib/datasheets/convert-datasheet-to-circuit-json"
import { getPartsEngineUrl } from "../lib/get-parts-engine-url"
import { getJstConnectorSearchConfig } from "../lib/jlc-parts-engine/get-jst-connector-search-config"

const ENV_KEY = "TSCIRCUIT_TEST_PARTS_ENGINE_BASE_URL"

afterEach(() => {
  delete process.env[ENV_KEY]
})

describe("getPartsEngineUrl", () => {
  test("ignores empty or whitespace-only baseUrl and env values and trims valid URLs", () => {
    process.env[ENV_KEY] = "   "
    expect(
      getPartsEngineUrl({
        path: "/resistors/list.json",
        baseUrl: "",
        environmentVariable: ENV_KEY,
        defaultBaseUrl: "https://jlcsearch.tscircuit.com",
      }).href,
    ).toBe("https://jlcsearch.tscircuit.com/resistors/list.json")

    process.env[ENV_KEY] = "  https://env.example.com/api/  "
    expect(
      getPartsEngineUrl({
        path: "/resistors/list.json",
        baseUrl: "   ",
        environmentVariable: ENV_KEY,
        defaultBaseUrl: "https://jlcsearch.tscircuit.com",
      }).href,
    ).toBe("https://env.example.com/api/resistors/list.json")
  })
})

describe("getJstConnectorSearchConfig", () => {
  test("returns undefined for Object.prototype property names", () => {
    for (const key of ["toString", "constructor", "valueOf", "__proto__"]) {
      expect(getJstConnectorSearchConfig(key as any)).toBeUndefined()
    }
  })
})

describe("convertDatasheetToCircuitJson", () => {
  test("merges unprefixed pinAttributes onto pin-prefixed pinInformation rows without creating duplicate ports", () => {
    const elements = convertDatasheetToCircuitJson({
      chipName: "TEST-IC",
      pinInformation: [{ pin_number: "pin1", name: ["VCC"] }],
      pinAttributes: {
        "1": { requiresPower: true },
      },
    })

    const ports = elements.filter((el) => el.type === "source_port")
    expect(ports).toHaveLength(1)
    expect(ports[0]).toMatchObject({
      name: "pin1",
      pin_number: 1,
      requires_power: true,
    })
  })
})
