import { describe, test, expect } from "bun:test"
import { getJlcPackageFromFootprinterString } from "../lib/footprint-translators/get-jlc-package-from-footprinter-string"

describe("getJlcPackageFromFootprinterString", () => {
  test("maps lowercase compact footprinter strings to JLC package names", () => {
    expect(getJlcPackageFromFootprinterString("sot23")).toBe("SOT-23")
    expect(getJlcPackageFromFootprinterString("sot223")).toBe("SOT-223")
    expect(getJlcPackageFromFootprinterString("sod123")).toBe("SOD-123")
    expect(getJlcPackageFromFootprinterString("sod323")).toBe("SOD-323")
    expect(getJlcPackageFromFootprinterString("sma")).toBe("SMA(DO-214AC)")
    expect(getJlcPackageFromFootprinterString("smb")).toBe("SMB(DO-214AA)")
    expect(getJlcPackageFromFootprinterString("to252")).toBe("TO-252-2(DPAK)")
  })

  test("is case-insensitive for footprinter strings", () => {
    expect(getJlcPackageFromFootprinterString("SOT23")).toBe("SOT-23")
    expect(getJlcPackageFromFootprinterString("Sot23")).toBe("SOT-23")
  })

  test("keeps capacitor handling intact", () => {
    expect(getJlcPackageFromFootprinterString("cap0603")).toBe("0603")
  })

  test("passes through already-canonical and unknown package names", () => {
    expect(getJlcPackageFromFootprinterString("SOT-23")).toBe("SOT-23")
    expect(getJlcPackageFromFootprinterString("0603")).toBe("0603")
    expect(getJlcPackageFromFootprinterString("2x4_p2.54")).toBe("2x4_p2.54")
  })
})
