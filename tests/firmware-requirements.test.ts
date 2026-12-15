import { expect, test } from "bun:test"
import {
  createDatasheetInformationLoader,
  reconcileDatasheetCircuitJson,
} from "../index"

test("datasheet requirements load as defaults and respect the existing attribute priority", async () => {
  const load = createDatasheetInformationLoader({
    platformFetch: async () =>
      Response.json({
        datasheet: {
          datasheet_id: "00000000-0000-4000-8000-000000000001",
          chip_name: "TPS63001DRCR",
          pin_information: [
            {
              pin_number: "1",
              name: ["VOUT"],
              description: "Output",
              capabilities: [],
            },
            {
              pin_number: "3",
              name: ["PGND"],
              description: "Ground",
              capabilities: [],
            },
          ],
          pin_attributes: {
            pin1: {
              requiresDecouplingCapacitor: true,
              decouplingGroundPin: "pin3",
              recommendedDecouplingCapacitorCapacitance: "15uF",
            },
            pin3: { requiresGround: true },
          },
        },
      }),
  })
  const datasheet = await load({ manufacturerPartNumber: "TPS63001DRCR" })
  expect(datasheet).toBeDefined()
  const result = reconcileDatasheetCircuitJson({
    circuitJson: [
      {
        type: "source_component",
        ftype: "simple_chip",
        source_component_id: "regulator",
        name: "U1",
        manufacturer_part_number: "TPS63001DRCR",
      },
      {
        type: "source_port",
        source_port_id: "out",
        source_component_id: "regulator",
        name: "VOUT",
        pin_number: 1,
        requires_decoupling_capacitor: false,
        min_decoupling_capacitance: 1e-6,
      },
      {
        type: "source_port",
        source_port_id: "gnd",
        source_component_id: "regulator",
        name: "PGND",
        pin_number: 3,
      },
    ],
    datasheetCircuitJson: datasheet!.circuitJson,
    attributePriority: "existing",
  })
  expect(
    result.circuitJson.find(
      (port) => port.type === "source_port" && port.pin_number === 1,
    ),
  ).toMatchObject({
    requires_decoupling_capacitor: false,
    decoupling_ground_pin: "pin3",
    min_decoupling_capacitance: 1e-6,
    recommended_decoupling_capacitor_capacitance: "15uF",
  })
  const datasheetPriority = reconcileDatasheetCircuitJson({
    circuitJson: result.circuitJson,
    datasheetCircuitJson: datasheet!.circuitJson,
    attributePriority: "datasheet",
  })
  expect(
    datasheetPriority.circuitJson.find(
      (port) => port.type === "source_port" && port.pin_number === 1,
    ),
  ).toMatchObject({
    requires_decoupling_capacitor: true,
    decoupling_ground_pin: "pin3",
  })
})

test("shared datasheets preserve capabilities without selecting project firmware settings", async () => {
  const load = createDatasheetInformationLoader({
    platformFetch: async () =>
      Response.json({
        datasheet: {
          datasheet_id: "00000000-0000-4000-8000-000000000002",
          chip_name: "EXAMPLE-MCU",
          pin_attributes: {
            pin1: {
              isGpio: true,
              capabilities: ["i2c_sda"],
              activeCapability: "i2c_sda",
              isUsingOpenDrain: true,
              canUseOpenDrain: true,
              firmwareControlMode: "fixed_high",
            },
          },
        },
      }),
  })
  const datasheet = await load({ manufacturerPartNumber: "EXAMPLE-MCU" })
  const port = datasheet!.circuitJson.find(
    (element) => element.type === "source_port",
  )!
  expect(port).toMatchObject({
    is_gpio: true,
    supports_i2c_sda: true,
    can_use_open_drain: true,
  })
  expect("is_configured_for_i2c_sda" in port).toBe(false)
  expect("is_using_open_drain" in port).toBe(false)
  expect("firmware_control_mode" in port).toBe(false)
  const result = reconcileDatasheetCircuitJson({
    circuitJson: [
      {
        type: "source_component",
        ftype: "simple_chip",
        source_component_id: "mcu",
        name: "U1",
        manufacturer_part_number: "EXAMPLE-MCU",
      },
      {
        type: "source_port",
        source_port_id: "gpio",
        source_component_id: "mcu",
        name: "GPIO",
        pin_number: 1,
        is_configured_for_i2c_sda: true,
        is_using_open_drain: true,
      },
    ],
    datasheetCircuitJson: datasheet!.circuitJson,
    attributePriority: "existing",
  })
  expect(
    result.circuitJson.find((element) => element.type === "source_port"),
  ).toMatchObject({
    is_configured_for_i2c_sda: true,
    is_using_open_drain: true,
    supports_i2c_sda: true,
  })
})
