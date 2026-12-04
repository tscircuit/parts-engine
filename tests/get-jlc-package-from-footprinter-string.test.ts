import { expect, test } from "bun:test"
import { getJlcPackageFromFootprinterString } from "../lib/footprint-translators/get-jlc-package-from-footprinter-string"

test("passive footprinter strings are unchanged", () => {
  expect(getJlcPackageFromFootprinterString("0603")).toBe("0603")
  expect(getJlcPackageFromFootprinterString("0402")).toBe("0402")
})

test("cap-prefixed strings keep legacy behavior", () => {
  expect(getJlcPackageFromFootprinterString("cap0603")).toBe("0603")
})

test("non-passive footprinter strings are converted to jlcsearch format", () => {
  // https://github.com/tscircuit/parts-engine/issues/83
  // jlcsearch expects e.g. "SOT-23", not "sot23"
  expect(getJlcPackageFromFootprinterString("sot23")).toBe("SOT-23")
  expect(getJlcPackageFromFootprinterString("sot223")).toBe("SOT-223")
  expect(getJlcPackageFromFootprinterString("sot25")).toBe("SOT-25")
  expect(getJlcPackageFromFootprinterString("sod123")).toBe("SOD-123")
  expect(getJlcPackageFromFootprinterString("to92")).toBe("TO-92")
  expect(getJlcPackageFromFootprinterString("to220")).toBe("TO-220")
  expect(getJlcPackageFromFootprinterString("soic8")).toBe("SOIC-8")
  expect(getJlcPackageFromFootprinterString("qfn32")).toBe("QFN-32")
  expect(getJlcPackageFromFootprinterString("dip8")).toBe("DIP-8")
})

test("non-passive footprinter strings with pin suffix are converted", () => {
  expect(getJlcPackageFromFootprinterString("sot23_6")).toBe("SOT-23-6")
  expect(getJlcPackageFromFootprinterString("sot23-5")).toBe("SOT-23-5")
})

test("explicit table covers names a generic rule cannot derive", () => {
  // Per PR #88 discussion: these need the DO-214 / special names
  expect(getJlcPackageFromFootprinterString("sma")).toBe("SMA(DO-214AC)")
  expect(getJlcPackageFromFootprinterString("smb")).toBe("SMB(DO-214AA)")
  expect(getJlcPackageFromFootprinterString("smc")).toBe("SMC(DO-214AB)")
  expect(getJlcPackageFromFootprinterString("sod123fl")).toBe("SOD-123FL")
  expect(getJlcPackageFromFootprinterString("dpak")).toBe("TO-252")
  expect(getJlcPackageFromFootprinterString("d2pak")).toBe("TO-263")
  // Plain TO names are kept (better coverage on the diodes table)
  expect(getJlcPackageFromFootprinterString("to252")).toBe("TO-252")
  expect(getJlcPackageFromFootprinterString("to263")).toBe("TO-263")
})

test("non-canonical spellings are normalized", () => {
  // Per PR #88 review: users write these variants in footprint props
  expect(getJlcPackageFromFootprinterString("SOT23")).toBe("SOT-23")
  expect(getJlcPackageFromFootprinterString("sot-23")).toBe("SOT-23")
  expect(getJlcPackageFromFootprinterString(" sot23 ")).toBe("SOT-23")
  expect(getJlcPackageFromFootprinterString("sot23_3p")).toBe("SOT-23-3")
  expect(getJlcPackageFromFootprinterString("sot23_5p")).toBe("SOT-23-5")
  expect(getJlcPackageFromFootprinterString("sot23_6p")).toBe("SOT-23-6")
  expect(getJlcPackageFromFootprinterString("sot23_3")).toBe("SOT-23-3")
  expect(getJlcPackageFromFootprinterString("SOIC8")).toBe("SOIC-8")
  // sot_23 is intentionally NOT mapped: footprinter parses it as a generic
  // 6-pin sot, mapping it to SOT-23 would put a 3-pin part on 6 pads
  expect(getJlcPackageFromFootprinterString("sot_23")).toBe("sot_23")
  // complex footprinter strings must survive normalization untouched
  expect(
    getJlcPackageFromFootprinterString(
      "pinrow6_rows1_p2.54mm_id1mm_od1.5mm_female",
    ),
  ).toBe("pinrow6_rows1_p2.54mm_id1mm_od1.5mm_female")
  expect(getJlcPackageFromFootprinterString("2x4_p2.54")).toBe("2x4_p2.54")
  expect(getJlcPackageFromFootprinterString("10k")).toBe("10k")
})

test("already-formatted and complex footprinter strings are unchanged", () => {
  expect(getJlcPackageFromFootprinterString("SOT-23")).toBe("SOT-23")
  expect(getJlcPackageFromFootprinterString("SOD-123")).toBe("SOD-123")
  expect(getJlcPackageFromFootprinterString("HC-49S")).toBe("HC-49S")
  expect(getJlcPackageFromFootprinterString("SMD")).toBe("SMD")
  expect(getJlcPackageFromFootprinterString("2x4_p2.54")).toBe("2x4_p2.54")
  expect(
    getJlcPackageFromFootprinterString(
      "pinrow6_rows1_p2.54mm_id1mm_od1.5mm_female",
    ),
  ).toBe("pinrow6_rows1_p2.54mm_id1mm_od1.5mm_female")
})
