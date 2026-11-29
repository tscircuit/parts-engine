import type { JlcSemiconductorPart } from "./types"

export const parseJlcPartAttributes = (
  attributes?: JlcSemiconductorPart["attributes"],
): Record<string, unknown> => {
  if (!attributes) return {}

  if (typeof attributes === "string") {
    try {
      const parsed = JSON.parse(attributes)
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
      return {}
    } catch {
      return {}
    }
  }

  if (typeof attributes === "object" && !Array.isArray(attributes)) {
    return attributes
  }

  return {}
}
