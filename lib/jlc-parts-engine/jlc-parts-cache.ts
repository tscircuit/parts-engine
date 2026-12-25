import { getPartsEngineUrl } from "../get-parts-engine-url"
import type { JlcPcbPartsEngineOptions } from "./types"

export const cache = new Map<string, any>()

const formatPayloadSnippet = (rawText: string) => {
  const normalized = rawText.replace(/\s+/g, " ").trim()
  return normalized.length > 200 ? `${normalized.slice(0, 200)}...` : normalized
}

const formatErrorDetail = (errorValue: unknown): string => {
  if (typeof errorValue === "string") return errorValue
  if (
    errorValue !== null &&
    typeof errorValue === "object" &&
    "message" in errorValue &&
    typeof (errorValue as { message?: unknown }).message === "string"
  ) {
    return (errorValue as { message: string }).message
  }
  try {
    return JSON.stringify(errorValue)
  } catch {
    return String(errorValue)
  }
}

const parseJlcSearchPayload = async (
  response: Response | undefined,
  cacheKey: string,
  expectedListKey: string,
) => {
  if (
    !response ||
    (typeof response.json !== "function" && typeof response.text !== "function")
  ) {
    throw new Error(`Invalid response from jlcsearch (${cacheKey})`)
  }

  if (typeof response.ok === "boolean" && !response.ok) {
    let snippet = ""
    if (typeof response.text === "function") {
      try {
        snippet = formatPayloadSnippet(await response.text())
      } catch {
        snippet = ""
      }
    }
    const statusLabel = response.statusText
      ? `${response.status} ${response.statusText}`
      : String(response.status)
    throw new Error(
      `jlcsearch request failed (${statusLabel}) for ${cacheKey}${snippet ? `: ${snippet}` : ""}`,
    )
  }

  let payload: unknown
  if (typeof response.text === "function") {
    const rawText = await response.text()
    try {
      payload = JSON.parse(rawText)
    } catch (error) {
      const snippet = formatPayloadSnippet(rawText)
      const reason =
        snippet || (error instanceof Error ? error.message : String(error))
      throw new Error(
        `Invalid JSON payload from jlcsearch (${cacheKey}): ${reason}`,
      )
    }
  } else {
    try {
      payload = await response.json()
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error)
      throw new Error(
        `Invalid JSON payload from jlcsearch (${cacheKey}): ${reason}`,
      )
    }
  }

  if (
    payload === null ||
    typeof payload !== "object" ||
    Array.isArray(payload)
  ) {
    const received =
      payload === null
        ? "null"
        : Array.isArray(payload)
          ? "array"
          : typeof payload
    throw new Error(
      `Invalid payload from jlcsearch (${cacheKey}): expected a JSON object, received ${received}`,
    )
  }

  const record = payload as Record<string, unknown>
  if ("error" in record && record.error && !(expectedListKey in record)) {
    throw new Error(
      `jlcsearch returned an error payload for ${cacheKey}: ${formatErrorDetail(record.error)}`,
    )
  }

  if (
    expectedListKey in record &&
    record[expectedListKey] !== undefined &&
    !Array.isArray(record[expectedListKey])
  ) {
    throw new Error(
      `Invalid payload from jlcsearch (${cacheKey}): expected "${expectedListKey}" to be an array`,
    )
  }

  return record
}

export const createJlcPartsFetcher =
  (
    options: Pick<
      JlcPcbPartsEngineOptions,
      "jlcSearchBaseUrl" | "platformFetch"
    > = {},
  ) =>
  async (name: string, params: Record<string, unknown>) => {
    const paramString = new URLSearchParams(
      Object.entries({ ...params, json: "true" }).map(
        ([name, constraint]): [string, string] => [name, String(constraint)],
      ),
    ).toString()
    const url = getPartsEngineUrl({
      path: `${name}/list?${paramString}`,
      baseUrl: options.jlcSearchBaseUrl,
      environmentVariable: "TSCIRCUIT_JLCSEARCH_BASE_URL",
      defaultBaseUrl: "https://jlcsearch.tscircuit.com",
    })
    const cacheKey = url.toString()

    if (cache.has(cacheKey)) {
      return cache.get(cacheKey)
    }

    const requestPromise = (async () => {
      const response = await (options.platformFetch ?? globalThis.fetch)(
        cacheKey,
      )
      return parseJlcSearchPayload(response, cacheKey, name)
    })()
    cache.set(cacheKey, requestPromise)

    try {
      const responseJson = await requestPromise
      cache.set(cacheKey, responseJson)
      return responseJson
    } catch (error) {
      if (cache.get(cacheKey) === requestPromise) {
        cache.delete(cacheKey)
      }
      throw error
    }
  }

export const getJlcPartsCached = createJlcPartsFetcher()

export const hasValidLcsc = (part: unknown): boolean =>
  part !== null &&
  typeof part === "object" &&
  "lcsc" in part &&
  ((typeof (part as { lcsc: unknown }).lcsc === "number" &&
    Number.isFinite((part as { lcsc: number }).lcsc)) ||
    (typeof (part as { lcsc: unknown }).lcsc === "string" &&
      (part as { lcsc: string }).lcsc.trim().length > 0))

export const withBasicPartPreference = (parts: any[] | undefined) => {
  if (!Array.isArray(parts)) return []
  return parts
    .filter(hasValidLcsc)
    .sort(
      (a: any, b: any) =>
        Number(b.is_basic ?? false) - Number(a.is_basic ?? false),
    )
}
