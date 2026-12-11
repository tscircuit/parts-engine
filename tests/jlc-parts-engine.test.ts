import { describe, test, expect, beforeEach, afterEach } from "bun:test"
import { jlcPartsEngine, cache } from "../lib/jlc-parts-engine"
import type { AnySourceComponent } from "circuit-json"

const originalFetch = globalThis.fetch
const getFirstFetchedUrl = (fetchedUrls: string[]) => {
  const firstFetchedUrl = fetchedUrls[0]
  if (!firstFetchedUrl) throw new Error("Expected at least one fetched URL")
  return new URL(firstFetchedUrl)
}

describe("jlcPartsEngine", () => {
  let fetchedUrls: string[]

  beforeEach(() => {
    cache.clear()
    fetchedUrls = []
    // Reset fetch fake between tests
    globalThis.fetch = (async (url: string) => {
      fetchedUrls.push(url)
      if (url.includes("/resistors/")) {
        return {
          json: async () => ({
            resistors: [{ lcsc: "1234" }, { lcsc: "5678" }, { lcsc: "9012" }],
          }),
        } as Response
      }
      if (url.includes("/capacitors/")) {
        return {
          json: async () => ({
            capacitors: [{ lcsc: "2345" }, { lcsc: "6789" }, { lcsc: "0123" }],
          }),
        } as Response
      }
      if (url.includes("/potentiometers/")) {
        return {
          json: async () => ({
            potentiometers: [
              { lcsc: "1234" },
              { lcsc: "5678" },
              { lcsc: "9012" },
            ],
          }),
        } as Response
      }
      if (url.includes("/headers/")) {
        return {
          json: async () => ({
            headers: [{ lcsc: "3456" }, { lcsc: "7890" }, { lcsc: "1234" }],
          }),
        } as Response
      }
      if (url.includes("/diodes/")) {
        return {
          json: async () => ({
            diodes: [{ lcsc: "4567" }, { lcsc: "8901" }, { lcsc: "2345" }],
          }),
        } as Response
      }
      if (url.includes("/leds/")) {
        const requestedColor = new URL(url).searchParams.get("color")
        const ledCandidates = [
          { lcsc: "965799", color: "red" },
          { lcsc: "111111", color: "green" },
        ]
        return {
          json: async () => ({
            leds: requestedColor
              ? ledCandidates.filter((led) => led.color === requestedColor)
              : ledCandidates,
          }),
        } as Response
      }
      if (url.includes("/fuses/")) {
        const requestedCurrentRating = new URL(url).searchParams.get(
          "current_rating",
        )
        const fuseCandidates = [
          { lcsc: "2830235", current_rating: 0.05 },
          { lcsc: "70073", current_rating: 0.35 },
          { lcsc: "57525", current_rating: 5 },
        ]
        return {
          json: async () => ({
            fuses: requestedCurrentRating
              ? fuseCandidates.filter(
                  (fuse) =>
                    fuse.current_rating === Number(requestedCurrentRating),
                )
              : fuseCandidates,
          }),
        } as Response
      }
      if (url.includes("/chips/")) {
        return {
          json: async () => ({
            chips: [{ lcsc: "5678" }, { lcsc: "9012" }, { lcsc: "3456" }],
          }),
        } as Response
      }
      if (url.includes("/transistors/")) {
        return {
          json: async () => ({
            transistors: [{ lcsc: "6789" }, { lcsc: "0123" }, { lcsc: "4567" }],
          }),
        } as Response
      }
      if (url.includes("/power_sources/")) {
        return {
          json: async () => ({
            power_sources: [
              { lcsc: "7890" },
              { lcsc: "1234" },
              { lcsc: "5678" },
            ],
          }),
        } as Response
      }
      if (url.includes("/inductors/")) {
        return {
          json: async () => ({
            inductors: [{ lcsc: "8901" }, { lcsc: "2345" }, { lcsc: "6789" }],
          }),
        } as Response
      }
      if (url.includes("/crystals/")) {
        return {
          json: async () => ({
            crystals: [{ lcsc: "9012" }, { lcsc: "3456" }, { lcsc: "7890" }],
          }),
        } as Response
      }
      if (url.includes("/mosfets/")) {
        return {
          json: async () => ({
            mosfets: [{ lcsc: "0123" }, { lcsc: "4567" }, { lcsc: "8901" }],
          }),
        } as Response
      }
      if (url.includes("/resonators/")) {
        return {
          json: async () => ({
            resonators: [{ lcsc: "1234" }, { lcsc: "5678" }, { lcsc: "9012" }],
          }),
        } as Response
      }
      if (url.includes("/switches/")) {
        const requestedSwitchType = new URL(url).searchParams.get("switch_type")
        const switchCandidates = [
          { lcsc: "2345", switch_type: "Tactile Switches" },
          { lcsc: "6789", switch_type: "Tactile Switches" },
          { lcsc: "0123", switch_type: "Tactile Switches" },
        ]
        return {
          json: async () => ({
            switches: requestedSwitchType
              ? switchCandidates.filter(
                  (switchCandidate) =>
                    switchCandidate.switch_type === requestedSwitchType,
                )
              : switchCandidates,
          }),
        } as Response
      }
      if (url.includes("/usb_c_connectors/")) {
        return {
          json: async () => ({
            usb_c_connectors: [
              { lcsc: "165948" },
              { lcsc: "165949" },
              { lcsc: "165950" },
            ],
          }),
        } as Response
      }
      if (url.includes("/jst_connectors/")) {
        return {
          json: async () => ({
            jst_connectors: [
              {
                lcsc: "398543",
                reference_series: "PH",
                attributes: '{"Holes Structure":"1x2P"}',
              },
              {
                lcsc: "495675",
                reference_series: "PA",
                attributes: '{"Pins Structure":"1x2P"}',
              },
              {
                lcsc: "131337",
                reference_series: "PH",
                attributes: '{"Pins Structure":"1x2P"}',
              },
              {
                lcsc: "173752",
                reference_series: "PH",
                attributes: { "Pins Structure": "1x2P" },
              },
            ],
          }),
        } as Response
      }
      return {} as Response
    }) as unknown as typeof fetch
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  test("should find resistor parts", async () => {
    const resistor: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_resistor",
      resistance: 10000,
      source_component_id: "source_component_0",
      name: "R1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: resistor,
      footprinterString: "0603",
    })

    expect(result).toEqual({
      jlcpcb: ["C1234", "C5678", "C9012"],
    })
  })

  test("should find resistor parts with kicad footprint", async () => {
    const resistor: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_resistor",
      resistance: 10000,
      source_component_id: "source_component_0",
      name: "R1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: resistor,
      footprinterString: "kicad:Resistor_SMD:R_0603_1608Metric",
    })

    expect(result).toEqual({
      jlcpcb: ["C1234", "C5678", "C9012"],
    })
  })

  test("should find capacitor parts", async () => {
    const capacitor: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_capacitor",
      capacitance: 100000,
      source_component_id: "source_component_0",
      name: "C1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: capacitor,
      footprinterString: "cap0603",
    })

    expect(result).toEqual({
      jlcpcb: ["C2345", "C6789", "C0123"],
    })
  })

  test("should find pin header parts", async () => {
    const header: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_pin_header",
      pin_count: 8,
      gender: "male",
      source_component_id: "source_component_0",
      name: "J1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: header,
      footprinterString: "2x4_p2.54",
    })

    expect(result).toEqual({
      jlcpcb: ["C3456", "C7890", "C1234"],
    })

    const headerUrl = getFirstFetchedUrl(fetchedUrls)
    expect(headerUrl.pathname).toBe("/headers/list")
    expect(headerUrl.searchParams.get("pitch")).toBe("2.54")
    expect(headerUrl.searchParams.get("num_pins")).toBe("8")
    expect(headerUrl.searchParams.get("gender")).toBe("male")
  })

  test("should find pin header parts with generated pinrow footprints", async () => {
    const header: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_pin_header",
      pin_count: 6,
      gender: "female",
      source_component_id: "source_component_0",
      name: "J2",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: header,
      footprinterString: "pinrow6_rows1_p2.54mm_id1mm_od1.5mm_female",
    })

    expect(result).toEqual({
      jlcpcb: ["C3456", "C7890", "C1234"],
    })

    const headerUrl = getFirstFetchedUrl(fetchedUrls)
    expect(headerUrl.pathname).toBe("/headers/list")
    expect(headerUrl.searchParams.get("pitch")).toBe("2.54")
    expect(headerUrl.searchParams.get("num_pins")).toBe("6")
    expect(headerUrl.searchParams.get("gender")).toBe("female")
  })

  test("should pass right-angle pin header filters when present", async () => {
    const header = {
      type: "source_component",
      ftype: "simple_pin_header",
      pin_count: 4,
      gender: "unpopulated",
      rightAngle: true,
      source_component_id: "source_component_0",
      name: "J3",
    } as unknown as AnySourceComponent

    const result = await jlcPartsEngine.findPart({
      sourceComponent: header,
      footprinterString: "pinrow4_rows1_p1.27mm_id0.65mm_od1mm",
    })

    expect(result).toEqual({
      jlcpcb: ["C3456", "C7890", "C1234"],
    })

    const headerUrl = getFirstFetchedUrl(fetchedUrls)
    expect(headerUrl.pathname).toBe("/headers/list")
    expect(headerUrl.searchParams.get("pitch")).toBe("1.27")
    expect(headerUrl.searchParams.get("num_pins")).toBe("4")
    expect(headerUrl.searchParams.get("gender")).toBeNull()
    expect(headerUrl.searchParams.get("is_right_angle")).toBe("true")
  })

  // potentiometers
  test("should find potentiometers", async () => {
    const potentiometer: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_potentiometer",
      source_component_id: "source_component_0",
      name: "P1",
      max_resistance: 10000,
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: potentiometer,
      footprinterString: "10k",
    })

    expect(result).toEqual({
      jlcpcb: ["C1234", "C5678", "C9012"],
    })
  })

  test("should find diode parts", async () => {
    const diode: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_diode",
      source_component_id: "source_component_0",
      name: "D1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: diode,
      footprinterString: "SOD-123",
    })

    expect(result).toEqual({
      jlcpcb: ["C4567", "C8901", "C2345"],
    })
  })

  test("passes the requested green LED color to jlcsearch", async () => {
    const greenLed: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_led",
      color: "green",
      source_component_id: "source_component_0",
      name: "D1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: greenLed,
      footprinterString: "0603",
    })
    const ledUrl = getFirstFetchedUrl(fetchedUrls)

    expect({
      requestedColorFilter: ledUrl.searchParams.get("color"),
      selectedSupplierPartNumbers: result.jlcpcb,
    }).toMatchInlineSnapshot(`
      {
        "requestedColorFilter": "green",
        "selectedSupplierPartNumbers": [
          "C111111",
        ],
      }
    `)
  })

  test("passes the requested 5A fuse current rating to jlcsearch", async () => {
    const fuse: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_fuse",
      current_rating_amps: 5,
      voltage_rating_volts: 32,
      source_component_id: "source_component_0",
      name: "F1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: fuse,
      footprinterString: "1206",
    })
    const fuseUrl = getFirstFetchedUrl(fetchedUrls)

    expect({
      requestedCurrentRating: fuseUrl.searchParams.get("current_rating"),
      selectedSupplierPartNumbers: result.jlcpcb,
    }).toMatchInlineSnapshot(`
      {
        "requestedCurrentRating": "5",
        "selectedSupplierPartNumbers": [
          "C57525",
        ],
      }
    `)
  })

  test("sends a 350mA fuse current rating as 0.35", async () => {
    const fuse: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_fuse",
      current_rating_amps: 0.35000000000000003,
      voltage_rating_volts: 32,
      source_component_id: "source_component_0",
      name: "F1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: fuse,
      footprinterString: "1206",
    })
    const fuseUrl = getFirstFetchedUrl(fetchedUrls)

    expect({
      requestedCurrentRating: fuseUrl.searchParams.get("current_rating"),
      selectedSupplierPartNumbers: result.jlcpcb,
    }).toMatchInlineSnapshot(`
      {
        "requestedCurrentRating": "0.35",
        "selectedSupplierPartNumbers": [
          "C70073",
        ],
      }
    `)
  })

  test("should find chip parts", async () => {
    const chip: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_chip",
      source_component_id: "source_component_0",
      name: "U1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: chip,
      footprinterString: "SOIC-8",
    })

    expect(result).toEqual({
      jlcpcb: ["C5678", "C9012", "C3456"],
    })
  })

  test("should find chip parts with kicad footprint", async () => {
    const chip: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_chip",
      source_component_id: "source_component_0",
      name: "U1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: chip,
      footprinterString: "kicad:Package_SO:SOIC-8_3.9x4.9mm_P1.27mm",
    })

    expect(result).toEqual({
      jlcpcb: ["C5678", "C9012", "C3456"],
    })
  })

  test("should find transistor parts", async () => {
    const transistor: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_transistor",
      transistor_type: "npn",
      source_component_id: "source_component_0",
      name: "Q1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: transistor,
      footprinterString: "SOT-23",
    })

    expect(result).toEqual({
      jlcpcb: ["C6789", "C0123", "C4567"],
    })
  })

  test("should find power source parts", async () => {
    const powerSource: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_power_source",
      voltage: 5,
      source_component_id: "source_component_0",
      name: "V1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: powerSource,
      footprinterString: "SOT-223",
    })

    expect(result).toEqual({
      jlcpcb: ["C7890", "C1234", "C5678"],
    })
  })

  test("should find inductor parts", async () => {
    const inductor: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_inductor",
      inductance: 100,
      source_component_id: "source_component_0",
      name: "L1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: inductor,
      footprinterString: "0603",
    })

    expect(result).toEqual({
      jlcpcb: ["C8901", "C2345", "C6789"],
    })
  })

  test("should find crystal parts", async () => {
    const crystal: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_crystal",
      frequency: 16000000,
      load_capacitance: 20,
      source_component_id: "source_component_0",
      name: "X1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: crystal,
      footprinterString: "HC-49S",
    })

    expect(result).toEqual({
      jlcpcb: ["C9012", "C3456", "C7890"],
    })
  })

  test("should find MOSFET parts", async () => {
    const mosfet: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_mosfet",
      mosfet_mode: "enhancement",
      channel_type: "n",
      source_component_id: "source_component_0",
      name: "M1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: mosfet,
      footprinterString: "SOT-23",
    })

    expect(result).toEqual({
      jlcpcb: ["C0123", "C4567", "C8901"],
    })
  })

  test("should find resonator parts", async () => {
    const resonator: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_resonator",
      frequency: 16000000,
      load_capacitance: 20,
      source_component_id: "source_component_0",
      name: "Y1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: resonator,
      footprinterString: "SMD",
    })

    expect(result).toEqual({
      jlcpcb: ["C1234", "C5678", "C9012"],
    })
  })

  test("finds switches without using the record type as a switch filter", async () => {
    const switch_: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_switch",
      source_component_id: "source_component_0",
      name: "SW1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: switch_,
      footprinterString: "SMD",
    })

    expect(result).toEqual({
      jlcpcb: ["C2345", "C6789", "C0123"],
    })

    const switchUrl = getFirstFetchedUrl(fetchedUrls)
    expect(switchUrl.pathname).toBe("/switches/list")
    expect(switchUrl.searchParams.has("switch_type")).toBe(false)
    expect(switchUrl.searchParams.get("package")).toBe("SMD")
  })

  test("should find usb_c connector parts", async () => {
    const connector = {
      type: "source_component",
      ftype: "simple_connector",
      standard: "usb_c",
      source_component_id: "source_component_0",
      name: "J1",
    } as AnySourceComponent

    const result = await jlcPartsEngine.findPart({
      sourceComponent: connector,
    })

    expect(result).toEqual({
      jlcpcb: ["C165948", "C165949", "C165950"],
    })
  })

  test("should find PCB-mount JST connector parts by family and pin count", async () => {
    const connector: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_connector",
      standard: "jst_ph",
      pin_count: 2,
      source_component_id: "source_component_0",
      name: "J2",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: connector,
    })

    expect(result).toEqual({
      jlcpcb: ["C131337", "C173752"],
    })

    const connectorUrl = getFirstFetchedUrl(fetchedUrls)
    expect(connectorUrl.pathname).toBe("/jst_connectors/list")
    expect(connectorUrl.searchParams.get("pitch_mm")).toBe("2")
    expect(connectorUrl.searchParams.get("num_pins")).toBe("2")
  })

  test("should skip JST searches without a pin count", async () => {
    const connector: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_connector",
      standard: "jst_ph",
      source_component_id: "source_component_0",
      name: "J3",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: connector,
    })

    expect(result).toEqual({})
    expect(fetchedUrls).toHaveLength(0)
  })

  test("should return empty object for unknown component types", async () => {
    const unknown: AnySourceComponent = {
      type: "source_component",
      ftype: "random" as any,
      source_component_id: "source_component_0",
      name: "U1",
      resistance: 10000,
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: unknown,
      footprinterString: "",
    })

    expect(result).toEqual({})
  })

  test("should handle missing API data", async () => {
    globalThis.fetch = (async () => ({
      json: async () => ({}),
    })) as unknown as typeof fetch

    const resistor: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_resistor",
      resistance: 1000,
      source_component_id: "source_component_0",
      name: "R2",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: resistor,
      footprinterString: "0603",
    })

    expect(result).toEqual({ jlcpcb: [] })
  })

  test("should prefer basic parts when available", async () => {
    // Override the global fetch mock for this specific test
    globalThis.fetch = (async (url: string) => {
      if (url.includes("/resistors/")) {
        return {
          json: async () => ({
            resistors: [
              { lcsc: "1111" }, // is_basic is undefined, treated as false
              { lcsc: "2222", is_basic: true },
              { lcsc: "3333", is_basic: false },
              { lcsc: "4444", is_basic: true },
              { lcsc: "5555" },
            ],
          }),
        } as Response
      }
      return {} as Response
    }) as unknown as typeof fetch

    const resistor: AnySourceComponent = {
      type: "source_component",
      ftype: "simple_resistor",
      resistance: 10000,
      source_component_id: "source_component_0",
      name: "R1",
    }

    const result = await jlcPartsEngine.findPart({
      sourceComponent: resistor,
      footprinterString: "0603",
    })

    // Expecting basic parts to be prioritized
    expect(result).toEqual({
      jlcpcb: ["C2222", "C4444", "C1111"],
    })
  })
})
