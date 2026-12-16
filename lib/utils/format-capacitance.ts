const trim = (value: number): string => String(Number(value.toPrecision(6)))

export function formatCapacitance(farads: number): string {
  if (!Number.isFinite(farads) || farads <= 0) return String(farads)
  if (farads < 1e-9) return `${trim(farads * 1e12)}pF`
  if (farads < 1e-7) return `${trim(farads * 1e9)}nF`
  if (farads < 1) return `${trim(farads * 1e6)}uF`
  return `${trim(farads)}F`
}
