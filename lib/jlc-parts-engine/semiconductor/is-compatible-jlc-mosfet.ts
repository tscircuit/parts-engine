import { collectAttributeStrings } from "./collect-attribute-strings"
import { parseJlcPartAttributes } from "./parse-jlc-part-attributes"
import type { JlcSemiconductorPart } from "./types"

const MOSFET_ATTRIBUTE_KEYS = ["Type", "type", "FET Type", "Number"]
const N_CHANNEL_RE = /\b(n[\s-]*channel|nmos)\b/i
const P_CHANNEL_RE = /\b(p[\s-]*channel|pmos)\b/i

export const isCompatibleJlcMosfet = (
  candidatePart: JlcSemiconductorPart,
  requestedSpec: {
    channelType?: "n" | "p"
    mosfetMode?: "enhancement" | "depletion"
  },
): boolean => {
  const parsedAttributes = parseJlcPartAttributes(candidatePart.attributes)
  const attributeText = collectAttributeStrings(
    parsedAttributes,
    MOSFET_ATTRIBUTE_KEYS,
  ).join(" ")

  if (requestedSpec.channelType) {
    const normalizedExplicitChannel = candidatePart.channel_type
      ?.trim()
      .toLowerCase()
    const explicitHasN =
      normalizedExplicitChannel === "n" ||
      N_CHANNEL_RE.test(normalizedExplicitChannel ?? "")
    const explicitHasP =
      normalizedExplicitChannel === "p" ||
      P_CHANNEL_RE.test(normalizedExplicitChannel ?? "")

    const attrHasN = N_CHANNEL_RE.test(attributeText)
    const attrHasP = P_CHANNEL_RE.test(attributeText)
    const descriptionText = candidatePart.description ?? ""
    const descHasN = N_CHANNEL_RE.test(descriptionText)
    const descHasP = P_CHANNEL_RE.test(descriptionText)

    const hasNChannel =
      explicitHasN || explicitHasP
        ? explicitHasN
        : attrHasN || attrHasP
          ? attrHasN
          : descHasN
    const hasPChannel =
      explicitHasN || explicitHasP
        ? explicitHasP
        : attrHasN || attrHasP
          ? attrHasP
          : descHasP

    if (hasNChannel && hasPChannel) return false

    const channelMatches =
      requestedSpec.channelType === "n" ? hasNChannel : hasPChannel

    if (!channelMatches) return false
  }

  if (requestedSpec.mosfetMode) {
    const combinedModeText = [
      candidatePart.mosfet_mode,
      attributeText,
      candidatePart.description,
    ]
      .filter((entry): entry is string => Boolean(entry))
      .join(" ")
    const hasEnhancement = /\benhancement\b/i.test(combinedModeText)
    const hasDepletion = /\bdepletion\b/i.test(combinedModeText)

    if (requestedSpec.mosfetMode === "depletion") {
      return hasDepletion && !hasEnhancement
    }

    if (hasDepletion && !hasEnhancement) {
      return false
    }
  }

  return true
}
