export const normalizeChipName = (chipName: string): string => {
  const normalized = chipName.replace(/[^0-9a-zA-Z_-]/g, "").toLowerCase()
  return /[a-z0-9]/.test(normalized)
    ? normalized
    : chipName.trim().toLowerCase()
}
