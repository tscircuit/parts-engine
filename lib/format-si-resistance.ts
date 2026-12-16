export const formatSiResistance = (
  ohms: number | string | undefined,
): string | number | undefined => {
  if (typeof ohms !== "number" || !Number.isFinite(ohms) || ohms <= 0) {
    return ohms
  }
  if (ohms >= 1e6) {
    return `${Number((ohms / 1e6).toPrecision(12))}M`
  }
  if (ohms >= 1e3) {
    return `${Number((ohms / 1e3).toPrecision(12))}k`
  }
  return `${Number(ohms.toPrecision(12))}`
}
