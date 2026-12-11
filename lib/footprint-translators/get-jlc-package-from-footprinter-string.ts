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

  // Normalize once before both lookups: accepts SOT23 / sot-23 / " sot23" /
  // sot23_3p style spellings (per PR #88 review discussion)
  const normalized = footprinterString.trim().toLowerCase()

  // Explicit table for package names a generic rule cannot derive
  // (verified against live jlcsearch, see PR discussion)
  const explicitPackages: Record<string, string> = {
    sma: "SMA(DO-214AC)",
    smb: "SMB(DO-214AA)",
    smc: "SMC(DO-214AB)",
    sod123fl: "SOD-123FL",
    dpak: "TO-252",
    d2pak: "TO-263",
    to252: "TO-252",
    to263: "TO-263",
  }
  const explicit = explicitPackages[normalized]
  if (explicit !== undefined) {
    return explicit
  }

  // "sot23" -> "SOT-23", "sot23_6" -> "SOT-23-6", "qfn32" -> "QFN-32",
  // "SOT23" / "sot-23" / "sot23_3p" also normalize to the same results
  const nonPassiveMatch = normalized.match(/^([a-z]+)-?(\d+)(?:[_-](\d+)p?)?$/)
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
