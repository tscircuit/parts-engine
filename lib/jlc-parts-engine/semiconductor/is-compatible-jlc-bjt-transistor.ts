import { collectAttributeStrings } from "./collect-attribute-strings"
import { parseJlcPartAttributes } from "./parse-jlc-part-attributes"
import type { JlcSemiconductorPart } from "./types"

const BJT_ATTRIBUTE_KEYS = ["Transistor Type", "type", "Type", "Number"]

export const isCompatibleJlcBjtTransistor = (
  candidatePart: JlcSemiconductorPart,
  requestedTransistorType?: "npn" | "pnp",
): boolean => {
  if (!requestedTransistorType) return true

  const parsedAttributes = parseJlcPartAttributes(candidatePart.attributes)
  const structuredText = [
    candidatePart.transistor_type,
    ...collectAttributeStrings(parsedAttributes, BJT_ATTRIBUTE_KEYS),
  ]
    .filter((entry): entry is string => Boolean(entry))
    .join(" ")

  const structuredHasNpn = /\bnpn\b/i.test(structuredText)
  const structuredHasPnp = /\bpnp\b/i.test(structuredText)
  const descriptionText = candidatePart.description ?? ""
  const hasNpn =
    structuredHasNpn || structuredHasPnp
      ? structuredHasNpn
      : /\bnpn\b/i.test(descriptionText)
  const hasPnp =
    structuredHasNpn || structuredHasPnp
      ? structuredHasPnp
      : /\bpnp\b/i.test(descriptionText)

  if (hasNpn && hasPnp) return false

  return requestedTransistorType === "npn" ? hasNpn : hasPnp
}
