import type { ChipProps, CommonComponentProps } from "@tscircuit/props"
import type { AnyCircuitElement, SourcePort } from "circuit-json"
import { toSourcePinAttributes } from "./to-source-pin-attributes"

export type StoredDatasheetPins = {
  chipName: string
  pinInformation?: { pin_number: string; name: string[] }[] | null
  internallyConnectedPins?: ChipProps["internallyConnectedPins"] | null
  pinAttributes?: CommonComponentProps["pinAttributes"] | null
}

export const physicalPinKey = (pin: string) => `pin${pin.replace(/^pin/, "")}`

/** Convert registry metadata once, before any supplier/footprint reconciliation. */
export const convertDatasheetToCircuitJson = ({
  chipName,
  pinInformation,
  pinAttributes,
  internallyConnectedPins,
}: StoredDatasheetPins): AnyCircuitElement[] => {
  const sourceComponentId = `datasheet:${encodeURIComponent(chipName)}`
  const ports = new Map<string, SourcePort>()
  const consumedKeys = new Set<string>()
  for (const pin of pinInformation ?? []) {
    const key = physicalPinKey(pin.pin_number)
    if (ports.has(key)) throw new Error(`Duplicate datasheet pin ${key}`)
    const attributes = {
      ...pinAttributes?.[pin.pin_number],
      ...pinAttributes?.[key],
    }
    consumedKeys.add(pin.pin_number)
    consumedKeys.add(key)
    const number = key.slice(3)
    ports.set(key, {
      type: "source_port",
      source_component_id: sourceComponentId,
      source_port_id: `${sourceComponentId}:${encodeURIComponent(key)}`,
      name: key,
      ...(/^\d+$/.test(number) ? { pin_number: Number(number) } : {}),
      port_hints: [...new Set([key, number, ...pin.name])],
      ...toSourcePinAttributes(attributes),
    })
  }
  // Label-keyed attributes remain separate records. They must be resolved
  // against imported signal labels before falling back to manufacturer rows.
  for (const [key, attributes] of Object.entries(pinAttributes ?? {})) {
    if (consumedKeys.has(key)) continue
    const physical = /^pin(?:\d+|[A-Z]+\d+)$/.test(key)
    const number = key.slice(3)
    ports.set(key, {
      type: "source_port",
      source_component_id: sourceComponentId,
      source_port_id: `${sourceComponentId}:${encodeURIComponent(key)}`,
      name: key,
      ...(physical && /^\d+$/.test(number)
        ? { pin_number: Number(number) }
        : {}),
      port_hints: physical ? [key, number] : [key],
      ...toSourcePinAttributes(attributes),
    })
  }
  // Resolve label identifiers in O(1): a null entry means the label is
  // ambiguous and must not connect. Physical pin keys stay a direct lookup.
  const portsByLabel = new Map<string, SourcePort | null>()
  for (const port of ports.values()) {
    const existingName = portsByLabel.get(port.name)
    if (existingName === undefined) portsByLabel.set(port.name, port)
    else if (existingName !== port) portsByLabel.set(port.name, null)
    for (const hint of port.port_hints ?? []) {
      const existingHint = portsByLabel.get(hint)
      if (existingHint === undefined) portsByLabel.set(hint, port)
      else if (existingHint !== port) portsByLabel.set(hint, null)
    }
  }
  const resolvePort = (identifier: string | number) => {
    const name = String(identifier)
    const physical = ports.get(physicalPinKey(name))
    if (physical) return physical
    return portsByLabel.get(name) ?? undefined
  }
  const internalGroups = internallyConnectedPins?.flatMap((group) => {
    const resolved = group.map(resolvePort)
    // Never partially publish a group whose physical pin identities are unknown.
    if (resolved.some((port) => !port)) return []
    const ids = [...new Set(resolved.map((port) => port!.source_port_id))]
    return ids.length >= 2 ? [ids] : []
  })
  return [
    {
      type: "source_component",
      ftype: "simple_chip",
      source_component_id: sourceComponentId,
      name: chipName,
      manufacturer_part_number: chipName,
      ...(internalGroups !== undefined
        ? { internally_connected_source_port_ids: internalGroups }
        : {}),
    },
    ...ports.values(),
  ]
}
