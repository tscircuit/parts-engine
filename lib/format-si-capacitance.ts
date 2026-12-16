export const formatSiCapacitance = (
  capacitance: number | string | undefined,
): string | undefined => {
  if (capacitance === undefined) return undefined

  if (typeof capacitance === "string") {
    const trimmed = capacitance.trim()
    if (!trimmed) return undefined
    const parsed = Number(trimmed)
    if (!Number.isFinite(parsed)) return trimmed
    return formatSiCapacitance(parsed)
  }

  if (!Number.isFinite(capacitance) || capacitance <= 0) {
    return String(capacitance)
  }

  const normalized = Number(capacitance.toPrecision(12))
  const abs = Math.abs(normalized)

  if (abs >= 1) {
    return `${normalized}F`
  }
  if (abs >= 1e-7) {
    return `${Number((normalized * 1e6).toPrecision(12))}uF`
  }
  if (abs >= 1e-9) {
    return `${Number((normalized * 1e9).toPrecision(12))}nF`
  }
  return `${Number((normalized * 1e12).toPrecision(12))}pF`
}
