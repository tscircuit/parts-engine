import type { SourceSimpleCapacitor } from "circuit-json"

type JlcCapacitor = {
  voltage_rating?: number | null
}

export const isCapacitorRatedForVoltage = (
  capacitor: JlcCapacitor,
  max_voltage_rating: SourceSimpleCapacitor["max_voltage_rating"],
): boolean => {
  if (max_voltage_rating === undefined) return true

  // An unknown voltage_rating can't be checked against the requested rating
  return (
    typeof capacitor.voltage_rating === "number" &&
    capacitor.voltage_rating >= max_voltage_rating
  )
}
