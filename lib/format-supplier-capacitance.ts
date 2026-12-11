const trimFloatPrecision = (scaledCapacitance: number): string =>
  String(Number(scaledCapacitance.toPrecision(12)))

/**
 * Formats a numeric Circuit JSON capacitance (in Farads) into standard SI
 * distributor query notation (`pF`, `nF`, `uF`, `F`) so DigiKey and Mouser
 * catalog searches do not receive raw float / scientific strings like `1e-7`
 * or `2.2e-11` (which return zero results).
 */
export const formatSupplierCapacitance = (
  capacitanceFarads: number | string | undefined,
): string | undefined => {
  if (capacitanceFarads === undefined) return undefined
  if (typeof capacitanceFarads === "string") {
    const trimmed = capacitanceFarads.trim()
    return trimmed || undefined
  }
  if (!Number.isFinite(capacitanceFarads) || capacitanceFarads <= 0) {
    return undefined
  }

  if (capacitanceFarads < 1e-9) {
    return `${trimFloatPrecision(capacitanceFarads * 1e12)}pF`
  }
  if (capacitanceFarads < 1e-7) {
    return `${trimFloatPrecision(capacitanceFarads * 1e9)}nF`
  }
  if (capacitanceFarads < 1) {
    return `${trimFloatPrecision(capacitanceFarads * 1e6)}uF`
  }
  return `${trimFloatPrecision(capacitanceFarads)}F`
}
