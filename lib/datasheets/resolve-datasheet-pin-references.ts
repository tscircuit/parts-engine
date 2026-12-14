import {
  findSourcePortByPinReference,
  type SourcePortId,
} from "@tscircuit/circuit-json-util"
import type { SourcePinAttributes, SourcePort } from "circuit-json"

export interface DatasheetPinReferenceContext {
  datasheetSourcePorts: SourcePort[]
  importedSourcePortIdsByDatasheetSourcePortId: Map<
    SourcePortId,
    SourcePortId[]
  >
  targetSourcePortsById: Map<SourcePortId, SourcePort>
}

function resolveDatasheetPinReference(
  pinReference: string,
  ctx: DatasheetPinReferenceContext,
): string {
  const datasheetPort = findSourcePortByPinReference(
    ctx.datasheetSourcePorts,
    pinReference,
  )
  if (!datasheetPort) return pinReference
  const importedSourcePortIds =
    ctx.importedSourcePortIdsByDatasheetSourcePortId.get(
      datasheetPort.source_port_id,
    )
  if (importedSourcePortIds?.length !== 1) return pinReference
  const targetPort = ctx.targetSourcePortsById.get(importedSourcePortIds[0]!)
  if (!targetPort) return pinReference
  return targetPort.pin_number === undefined
    ? targetPort.name
    : `pin${targetPort.pin_number}`
}

/** Translate inherited local pin references through the same exact physical mapping as their facts. */
export function resolveDatasheetPinReferences(
  attributes: SourcePinAttributes,
  ctx: DatasheetPinReferenceContext,
): SourcePinAttributes {
  return {
    ...attributes,
    ...(attributes.decoupling_ground_pin === undefined
      ? {}
      : {
          decoupling_ground_pin: resolveDatasheetPinReference(
            attributes.decoupling_ground_pin,
            ctx,
          ),
        }),
    ...(attributes.controlled_power_pins === undefined
      ? {}
      : {
          controlled_power_pins: attributes.controlled_power_pins.map(
            (pinReference) => resolveDatasheetPinReference(pinReference, ctx),
          ),
        }),
  }
}
