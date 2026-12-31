import { parseResult, TIMEOUT_MS } from "./contracts"
import type { Mode } from "./contracts"

export const API_ORIGIN = process.env.PLASMO_PUBLIC_API_ORIGIN
export async function scanContent(mode: Mode, input: string) {
  if (!API_ORIGIN)
    throw new Error(
      "API is not configured. Rebuild the extension with an API origin."
    )
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS)
  try {
    const response = await fetch(`${API_ORIGIN}/api/v1/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [mode === "message" ? "text" : "url"]: input }),
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
      signal: controller.signal
    })
    if (!response.ok) {
      if (response.status === 422 || response.status === 400)
        throw new Error(
          "The service rejected this input. Check its format and length."
        )
      if (response.status === 429)
        throw new Error("Too many scans. Wait a moment before retrying.")
      throw new Error("The scan service is unavailable. Please retry later.")
    }
    if (!response.headers.get("content-type")?.includes("application/json"))
      throw new Error("The service returned an invalid result. Please retry.")
    const reader = response.body?.getReader()
    if (!reader) throw new Error("The service returned an empty response.")
    const chunks: Uint8Array[] = []
    let size = 0
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 65536) {
        await reader.cancel()
        throw new Error("The service returned an oversized result.")
      }
      chunks.push(value)
    }
    const bytes = new Uint8Array(size)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.length
    }
    let data: unknown
    try {
      data = JSON.parse(new TextDecoder().decode(bytes))
    } catch {
      throw new Error("The service returned an invalid result. Please retry.")
    }
    return parseResult(data, mode)
  } catch (error) {
    if (controller.signal.aborted)
      throw new Error("The scan timed out. Check your connection and retry.")
    if (error instanceof TypeError)
      throw new Error(
        "Could not reach the scan service. Check your connection and that the service is running."
      )
    throw error
  } finally {
    clearTimeout(timer)
  }
}
