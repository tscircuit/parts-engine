import { expect, test } from "bun:test"
import {
  createDatasheetInformationLoader,
  reconcileDatasheetCircuitJson,
} from "../index"

test("TPS63020 references follow physical pad mappings when the supplier and project rename PGND and VOUT", async () => {
  const load = createDatasheetInformationLoader({
    platformFetch: async () =>
      Response.json({
        datasheet: {
          datasheet_id: "00000000-0000-4000-8000-000000000003",
          chip_name: "TPS63020DSJR",
          pin_information: [
            {
              pin_number: "4",
              name: ["VOUT"],
              description: "Output",
              capabilities: [],
            },
            {
              pin_number: "EP",
              name: ["PGND", "ThermalPad"],
              description: "Exposed power ground pad",
              capabilities: [],
            },
            {
              pin_number: "12",
              name: ["EN"],
              description: "Enable",
              capabilities: [],
            },
          ],
          pin_attributes: {
            pin4: {
              requiresDecouplingCapacitor: true,
              decouplingGroundPin: "PGND",
            },
            pin12: { isSoftwareControl: true, controlledPowerPins: ["VOUT"] },
          },
        },
      }),
  })
  const datasheet = await load({ manufacturerPartNumber: "TPS63020DSJR" })
  const result = reconcileDatasheetCircuitJson({
    circuitJson: [
      {
        type: "source_component",
        ftype: "simple_chip",
        source_component_id: "reg",
        name: "U1",
        manufacturer_part_number: "TPS63020DSJR",
      },
      {
        type: "source_port",
        source_port_id: "out",
        source_component_id: "reg",
        name: "OUTPUT",
        pin_number: 4,
      },
      {
        type: "source_port",
        source_port_id: "pad",
        source_component_id: "reg",
        name: "THERMAL",
        pin_number: 15,
        port_hints: ["EP"],
      },
      {
        type: "source_port",
        source_port_id: "enable",
        source_component_id: "reg",
        name: "ENABLE",
        pin_number: 12,
        firmware_control_mode: "external",
      },
    ],
    datasheetCircuitJson: datasheet!.circuitJson,
    attributePriority: "existing",
  })
  expect(
    result.circuitJson.find(
      (element) =>
        element.type === "source_port" && element.source_port_id === "out",
    ),
  ).toMatchObject({
    requires_decoupling_capacitor: true,
    decoupling_ground_pin: "pin15",
  })
  expect(
    result.circuitJson.find(
      (element) =>
        element.type === "source_port" && element.source_port_id === "enable",
    ),
  ).toMatchObject({
    controlled_power_pins: ["pin4"],
    firmware_control_mode: "external",
  })
})
