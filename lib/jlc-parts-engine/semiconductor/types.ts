export type JlcSemiconductorPart = {
  lcsc?: string | number
  description?: string
  attributes?: string | Record<string, unknown>
  transistor_type?: string
  channel_type?: string
  mosfet_mode?: string
  is_basic?: boolean
}
