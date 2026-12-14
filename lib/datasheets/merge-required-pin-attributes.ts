import type { SourcePinAttributes } from "circuit-json"

/** Project selections can refine requirements but cannot remove required support hardware. */
export function mergeRequiredPinAttributes({
  existing,
  datasheet,
}: {
  existing: SourcePinAttributes
  datasheet: SourcePinAttributes
}): SourcePinAttributes {
  const merged = { ...datasheet, ...existing }
  if (datasheet.is_software_control) merged.is_software_control = true
  if (datasheet.controlled_power_pins !== undefined)
    merged.controlled_power_pins = datasheet.controlled_power_pins
  if (datasheet.requires_decoupling_capacitor)
    merged.requires_decoupling_capacitor = true
  const minimums = [
    existing.min_decoupling_capacitance,
    datasheet.min_decoupling_capacitance,
  ].filter((capacitance): capacitance is number => capacitance !== undefined)
  const maximums = [
    existing.max_decoupling_capacitance,
    datasheet.max_decoupling_capacitance,
  ].filter((capacitance): capacitance is number => capacitance !== undefined)
  if (minimums.length) merged.min_decoupling_capacitance = Math.max(...minimums)
  if (maximums.length) merged.max_decoupling_capacitance = Math.min(...maximums)
  if (datasheet.decoupling_ground_pin !== undefined)
    merged.decoupling_ground_pin = datasheet.decoupling_ground_pin
  return merged
}
