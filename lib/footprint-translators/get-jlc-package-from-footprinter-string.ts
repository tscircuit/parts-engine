/**
 * Transforms a generic "footprinter string" into a JLC-compatible package name.
 * e.g. "cap0603" -> "0603"
 *
 * Passive two-dimensional packages like "0603" are used as-is, but
 * non-passive footprinter strings are lowercase and un-hyphenated
 * (e.g. "sot23", "sod123", "to92", "soic8") while jlcsearch expects the
 * hyphenated upper-case form (e.g. "SOT-23", "SOD-123", "TO-92", "SOIC-8").
 * Sending "sot23" as the `package` constraint returns zero results, so
 * non-passive parts never resolve.
 */
export const getJlcPackageFromFootprinterString = (
  footprinterString: string,
): string => {
  if (footprinterString.includes("cap")) {
    return footprinterString.replace(/cap/g, "")
  }

  // "sot23" -> "SOT-23", "sot23_6" -> "SOT-23-6", "qfn32" -> "QFN-32"
  const nonPassiveMatch = footprinterString.match(
    /^([a-z]+)(\d+)(?:[_-](\d+))?$/,
  )
  if (nonPassiveMatch) {
    const letters = nonPassiveMatch[1]
    const firstNumber = nonPassiveMatch[2]
    if (letters !== undefined && firstNumber !== undefined) {
      const jlcPackage = `${letters.toUpperCase()}-${firstNumber}`
      const pinSuffix = nonPassiveMatch[3]
      return pinSuffix ? `${jlcPackage}-${pinSuffix}` : jlcPackage
    }
  }

  return footprinterString
}
