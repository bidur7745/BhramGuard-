import limits from "../../shared/scan-limits.json"

export { limits }
export type Mode = "message" | "link"
export type Tier = "low" | "medium" | "high" | "critical"
export type ModelResult = {
  kind: "text" | "url"
  label: 0 | 1
  phishing_probability: number
  risk_score: number
  best_model_name: string | null
}
export type ScanResult = {
  risk_score: number
  risk_level: Tier
  results: ModelResult[]
}
export type ScanState =
  | { status: "idle" }
  | { status: "pending"; id: string; mode: Mode; updatedAt: number }
  | {
      status: "result"
      id: string
      mode: Mode
      updatedAt: number
      result: ScanResult
    }
  | {
      status: "error"
      id: string
      mode: Mode
      updatedAt: number
      error: string
    }

export const TIMEOUT_MS = 15000
export const STATE_KEY = "scanState"
export const RESULT_TTL_MS = 15 * 60 * 1000
export function inputError(mode: Mode, input: unknown): string {
  if (typeof input !== "string" || !input.trim())
    return `Enter a ${mode === "message" ? "message" : "link"} first.`
  const limit = mode === "message" ? limits.text : limits.url
  if (Array.from(input).length > limit)
    return `Use at most ${limit.toLocaleString()} characters.`
  if (mode === "link") {
    try {
      const url = new URL(input)
      if (
        !/^https?:\/\//i.test(input) ||
        /[\s\\\u0000-\u001f]/u.test(input) ||
        !url.hostname ||
        url.username ||
        url.password ||
        /^https?:\/\/[^/?#]*@/i.test(input)
      )
        throw new Error()
    } catch {
      return "Enter a complete http:// or https:// link without credentials or whitespace."
    }
  }
  return ""
}
const isNumber = (value: unknown, max: number): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= max
export function parseResult(value: unknown, mode: Mode): ScanResult {
  const data = value as Record<string, any>
  const fail = () => {
    throw new Error("The service returned an invalid result. Please retry.")
  }
  if (
    !data ||
    typeof data !== "object" ||
    !isNumber(data.risk_score, 100) ||
    !["low", "medium", "high", "critical"].includes(data.risk_level) ||
    !Array.isArray(data.results) ||
    data.results.length !== 1
  )
    return fail()
  const tier =
    data.risk_score >= 80
      ? "critical"
      : data.risk_score >= 60
        ? "high"
        : data.risk_score >= 35
          ? "medium"
          : "low"
  const row = data.results[0]
  if (
    tier !== data.risk_level ||
    !row ||
    row.kind !== (mode === "message" ? "text" : "url") ||
    ![0, 1].includes(row.label) ||
    !isNumber(row.risk_score, 100) ||
    !isNumber(row.phishing_probability, 1) ||
    (row.best_model_name != null &&
      (typeof row.best_model_name !== "string" ||
        row.best_model_name.length > 200)) ||
    Math.abs(row.risk_score - data.risk_score) > 0.02 ||
    Math.abs(row.phishing_probability * 100 - row.risk_score) > 0.02 ||
    row.label !== Number(row.phishing_probability >= 0.5)
  )
    return fail()
  return {
    risk_score: data.risk_score,
    risk_level: data.risk_level,
    results: [
      {
        kind: row.kind,
        label: row.label,
        risk_score: row.risk_score,
        phishing_probability: row.phishing_probability,
        best_model_name: row.best_model_name ?? null
      }
    ]
  }
}
