import { scanContent } from "./lib/api"
import {
  inputError,
  RESULT_TTL_MS,
  STATE_KEY,
  TIMEOUT_MS
} from "./lib/contracts"
import type { ScanState } from "./lib/contracts"

let active: Extract<ScanState, { status: "pending" }> | null = null
const save = async (state: ScanState) => {
  await chrome.storage.session.set({ [STATE_KEY]: state })
  return state
}

async function getState(): Promise<ScanState> {
  if (active) return active
  const stored = (await chrome.storage.session.get(STATE_KEY))[STATE_KEY] as
    | ScanState
    | undefined
  if (!stored || stored.status === "idle") return { status: "idle" }
  if (Date.now() - stored.updatedAt > RESULT_TTL_MS)
    return save({ status: "idle" })
  if (stored.status === "pending")
    return save({
      ...stored,
      status: "error",
      error: "The previous scan was interrupted. Paste your input and retry."
    })
  return stored
}

async function handle(message: unknown): Promise<ScanState> {
  const data = message as Record<string, unknown>
  if (!data || typeof data !== "object")
    throw new Error("Invalid extension message.")
  if (data.type === "scan:status") return getState()
  if (
    data.type !== "scan:start" ||
    (data.mode !== "message" && data.mode !== "link")
  )
    throw new Error("Invalid scan request.")
  const error = inputError(data.mode, data.input)
  if (error) throw new Error(error)
  if (active && Date.now() - active.updatedAt < TIMEOUT_MS + 5000) return active
  const pending: Extract<ScanState, { status: "pending" }> = {
    status: "pending",
    id: crypto.randomUUID(),
    mode: data.mode,
    updatedAt: Date.now()
  }
  active = pending
  try {
    await save(pending)
  } catch (error) {
    active = null
    throw error
  }
  void (async () => {
    let finished: ScanState
    try {
      finished = {
        ...pending,
        status: "result",
        result: await scanContent(pending.mode, data.input as string),
        updatedAt: Date.now()
      }
    } catch (error) {
      finished = {
        ...pending,
        status: "error",
        error:
          error instanceof Error ? error.message : "Scan failed. Please retry.",
        updatedAt: Date.now()
      }
    }
    try {
      if (active?.id === pending.id) await save(finished)
    } finally {
      if (active?.id === pending.id) active = null
    }
  })().catch(() => {
    /* A stored pending state is recovered as interrupted on the next status request. */
  })
  return pending
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (
    sender.id !== chrome.runtime.id ||
    !["popup.html", "sidepanel.html"].some(
      (path) => sender.url === chrome.runtime.getURL(path)
    )
  )
    return false
  handle(message).then(
    (state) => respond({ state }),
    () =>
      respond({
        error:
          "Unable to process this request. Check the input or reload the extension."
      })
  )
  return true
})
