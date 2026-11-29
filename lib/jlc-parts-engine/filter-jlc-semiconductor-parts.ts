export type JlcSemiconductorPart = {
  lcsc?: string | number
  description?: string
  attributes?: string | Record<string, unknown>
  transistor_type?: string
  channel_type?: string
  mosfet_mode?: string
  is_basic?: boolean
}

const BJT_ATTRIBUTE_KEYS = ["Transistor Type", "type", "Type", "Number"]
const MOSFET_ATTRIBUTE_KEYS = ["Type", "type", "FET Type", "Number"]

const parseJlcPartAttributes = (
  attributes: JlcSemiconductorPart["attributes"],
): Record<string, unknown> | undefined => {
  if (!attributes) return undefined

  if (typeof attributes === "string") {
    try {
      const parsed = JSON.parse(attributes)
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
      return undefined
    } catch {
      return undefined
    }
  }

  if (typeof attributes === "object" && !Array.isArray(attributes)) {
    return attributes
  }

  return undefined
}

const collectAttributeStrings = (
  attributes: Record<string, unknown> | undefined,
  keys: string[],
): string[] => {
  if (!attributes) return []

  const collectedStrings: string[] = []
  for (const key of keys) {
    const field = attributes[key]
    if (typeof field === "string" && field.trim().length > 0) {
      collectedStrings.push(field)
    }
  }
  return collectedStrings
}

const detectBjtPolarityFromText = (
  text: string,
): { hasNpn: boolean; hasPnp: boolean } => ({
  hasNpn: /\bnpn\b/i.test(text),
  hasPnp: /\bpnp\b/i.test(text),
})

const detectMosfetChannelFromText = (
  text: string,
): { hasNChannel: boolean; hasPChannel: boolean } => ({
  hasNChannel: /\b(n[\s-]*channel|nmos)\b/i.test(text),
  hasPChannel: /\b(p[\s-]*channel|pmos)\b/i.test(text),
})

const detectMosfetModeFromText = (
  text: string,
): { hasEnhancement: boolean; hasDepletion: boolean } => ({
  hasEnhancement: /\benhancement\b/i.test(text),
  hasDepletion: /\bdepletion\b/i.test(text),
})

export const isCompatibleJlcBjtTransistor = (
  candidatePart: JlcSemiconductorPart,
  requestedTransistorType: "npn" | "pnp" | undefined,
): boolean => {
  if (!requestedTransistorType) return true

  const parsedAttributes = parseJlcPartAttributes(candidatePart.attributes)
  const structuredText = [
    candidatePart.transistor_type,
    ...collectAttributeStrings(parsedAttributes, BJT_ATTRIBUTE_KEYS),
  ]
    .filter((entry): entry is string => Boolean(entry))
    .join(" ")

  const structuredPolarity = detectBjtPolarityFromText(structuredText)
  const polarity =
    structuredPolarity.hasNpn || structuredPolarity.hasPnp
      ? structuredPolarity
      : detectBjtPolarityFromText(candidatePart.description ?? "")

  if (polarity.hasNpn && polarity.hasPnp) return false

  return requestedTransistorType === "npn" ? polarity.hasNpn : polarity.hasPnp
}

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
      detectMosfetChannelFromText(normalizedExplicitChannel ?? "").hasNChannel
    const explicitHasP =
      normalizedExplicitChannel === "p" ||
      detectMosfetChannelFromText(normalizedExplicitChannel ?? "").hasPChannel

    const attributeChannel = detectMosfetChannelFromText(attributeText)
    const descriptionChannel = detectMosfetChannelFromText(
      candidatePart.description ?? "",
    )

    const channel =
      explicitHasN || explicitHasP
        ? { hasNChannel: explicitHasN, hasPChannel: explicitHasP }
        : attributeChannel.hasNChannel || attributeChannel.hasPChannel
          ? attributeChannel
          : descriptionChannel

    if (channel.hasNChannel && channel.hasPChannel) return false

    const channelMatches =
      requestedSpec.channelType === "n"
        ? channel.hasNChannel
        : channel.hasPChannel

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
    const mode = detectMosfetModeFromText(combinedModeText)

    if (requestedSpec.mosfetMode === "depletion") {
      return mode.hasDepletion && !mode.hasEnhancement
    }

    if (mode.hasDepletion && !mode.hasEnhancement) {
      return false
    }
  }

  return true
}
