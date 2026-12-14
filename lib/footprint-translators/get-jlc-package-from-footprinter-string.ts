/**
 * Transforms a generic "footprinter string" into a JLC-compatible package name.
 * e.g. "cap0603" -> "0603", "sot23" -> "SOT-23", "sod123" -> "SOD-123".
 *
 * JLC search matches `package` exactly, and its package names use the
 * canonical uppercase-with-hyphen spelling (SOT-23, SOD-123, SMA(DO-214AC),
 * ...). Footprinter strings, however, use lowercase-and-compact spelling
 * (sot23, sod123, sma, ...). This table bridges the two so that active
 * components (mosfets, transistors, diodes) on non-passive footprints can
 * resolve a supplier part instead of being sent `sot23` and matching nothing.
 */

const FOOTPRINTER_TO_JLC_PACKAGE: Record<string, string> = {
  // Small outline transistor (SOT) families
  sot23: "SOT-23",
  sot223: "SOT-223",
  sot89: "SOT-89",
  sot323: "SOT-323",
  sot363: "SOT-363",
  sot523: "SOT-523",
  sot666: "SOT-666",

  // TO transistor packages
  to92: "TO-92",
  to220: "TO-220",
  to220_2: "TO-220-2",
  to247: "TO-247",
  to252: "TO-252-2(DPAK)",
  to263: "TO-263",

  // Small outline diode (SOD) families
  sod123: "SOD-123",
  sod123f: "SOD-123F",
  sod323: "SOD-323",
  sod523: "SOD-523",
  sod723: "SOD-723",
  sod882: "SOD-882",

  // Diode outline packages
  do214ac: "SMA(DO-214AC)",
  do214aa: "SMB(DO-214AA)",
  do214ab: "SMC(DO-214AB)",
  sma: "SMA(DO-214AC)",
  smb: "SMB(DO-214AA)",
  smc: "SMC(DO-214AB)",

  // DFN / QFN style packages
  dfn8: "DFN-8",
  dfn10: "DFN-10",
  qfn32: "QFN-32",
}

export const getJlcPackageFromFootprinterString = (
  footprinterString: string,
): string => {
  if (footprinterString.includes("cap")) {
    return footprinterString.replace(/cap/g, "")
  }

  const normalized = footprinterString.toLowerCase()
  const mapped = FOOTPRINTER_TO_JLC_PACKAGE[normalized]
  if (mapped) {
    return mapped
  }

  return footprinterString
}
