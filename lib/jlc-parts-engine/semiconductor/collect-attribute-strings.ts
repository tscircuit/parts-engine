export const collectAttributeStrings = (
  attributes: Record<string, unknown>,
  keys: string[],
): string[] => {
  const collectedStrings: string[] = []
  for (const key of keys) {
    const field = attributes[key]
    if (typeof field === "string" && field.trim().length > 0) {
      collectedStrings.push(field)
    }
  }
  return collectedStrings
}
