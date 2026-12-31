import logo from "data-base64:~assets/brand.png"
import { useEffect, useRef, useState } from "react"

import { API_ORIGIN } from "./lib/api"
import { inputError, limits, STATE_KEY } from "./lib/contracts"
import type { Mode, ScanState } from "./lib/contracts"

import "./style.css"

function ScanIcon({ kind }: { kind: "message" | "link" | "shield" | "arrow" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true">
      {kind === "message" ? (
        <>
          <path d="M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 3V6a2 2 0 0 1 2-2Z" />
          <path d="M7 9h10M7 13h6" />
        </>
      ) : kind === "link" ? (
        <>
          <path
            d="m10 14 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0M16 8l1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0"
            transform="translate(1 0) scale(.9 1)"
          />
        </>
      ) : kind === "shield" ? (
        <>
          <path d="m12 2 8 3v6c0 5-5 9-8 11-3-2-8-6-8-11V5Z" />
          <path d="M12 8v5m0 4v.1" />
        </>
      ) : (
        <path d="M5 12h14m-5-5 5 5-5 5" />
      )}
    </svg>
  )
}

async function message(data: object): Promise<ScanState> {
  if (!globalThis.chrome?.runtime?.sendMessage)
    throw new Error("Open this popup from the installed extension.")
  let timer: ReturnType<typeof setTimeout>
  try {
    const reply = await Promise.race([
      chrome.runtime.sendMessage(data),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                "The extension stopped responding. Reopen it to recover your scan."
              )
            ),
          5000
        )
      })
    ])
    if (reply?.error || !reply?.state)
      throw new Error(
        reply?.error ||
          "The extension returned no state. Reopen it to recover your scan."
      )
    return reply.state
  } finally {
    clearTimeout(timer)
  }
}

export function Scanner({
  surface = "popup"
}: {
  surface?: "popup" | "sidepanel"
}) {
  const [windowId, setWindowId] = useState<number>()
  const [panelError, setPanelError] = useState("")
  const [mode, setMode] = useState<Mode>("message")
  const [input, setInput] = useState("")
  const [state, setState] = useState<ScanState>({ status: "idle" })
  const [ready, setReady] = useState(false)
  const [validation, setValidation] = useState("")
  const [connectionError, setConnectionError] = useState("")
  const field = useRef<HTMLTextAreaElement>(null)
  const busy = useRef(false)
  const mounted = useRef(true)
  const generation = useRef(0)
  const scanning = state.status === "pending"
  const result = state.status === "result" ? state.result : null
  const limit = mode === "message" ? limits.text : limits.url

  useEffect(() => {
    if (surface !== "popup") return
    let cancelled = false
    chrome.windows
      .getCurrent()
      .then((current) => {
        if (!cancelled) setWindowId(current.id)
      })
      .catch(() => {
        if (!cancelled)
          setPanelError(
            "Could not find the browser window. Reopen the popup to try again."
          )
      })
    return () => {
      cancelled = true
    }
  }, [surface])

  useEffect(() => {
    const onChange = (
      changes: { [key: string]: chrome.storage.StorageChange },
      area: string
    ) => {
      // Keep an empty companion view up to date without replacing an unsent draft.
      if (area !== "session" || !changes[STATE_KEY]?.newValue || input.trim())
        return
      const next = changes[STATE_KEY].newValue as ScanState
      setState(next)
      if (next.status !== "idle") setMode(next.mode)
    }
    chrome.storage.onChanged.addListener(onChange)
    return () => chrome.storage.onChanged.removeListener(onChange)
  }, [input])

  function openSidePanel() {
    setPanelError("")
    if (!chrome.sidePanel?.open) {
      setPanelError(
        "Side panel opening requires Chrome 116 or newer. You can keep scanning in this popup."
      )
      return
    }
    if (windowId === undefined) {
      setPanelError("The browser window is not ready. Try again in a moment.")
      return
    }
    // Call directly from the click handler to retain Chrome's user gesture.
    chrome.sidePanel.open({ windowId }).catch(() => {
      setPanelError(
        "Could not open the side panel. Reload the extension and try again; the popup is still available."
      )
    })
  }

  useEffect(() => {
    mounted.current = true
    message({ type: "scan:status" })
      .then((next) => {
        if (!mounted.current) return
        setState(next)
        if (next.status !== "idle") setMode(next.mode)
      })
      .catch((error) => {
        if (mounted.current) setConnectionError(error.message)
      })
      .finally(() => {
        if (mounted.current) setReady(true)
      })
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (!scanning) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    async function poll() {
      try {
        const next = await message({ type: "scan:status" })
        if (!cancelled) {
          setState(next)
          if (next.status === "pending") timer = setTimeout(poll, 500)
        }
      } catch (error) {
        if (!cancelled) {
          setConnectionError(error.message)
          setState({ status: "idle" })
        }
      }
    }
    timer = setTimeout(poll, 500)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [scanning])

  function reset() {
    generation.current++
    setState({ status: "idle" })
    setValidation("")
    setConnectionError("")
  }
  async function scan() {
    if (busy.current || scanning) return
    const error = inputError(mode, input)
    setValidation(error)
    if (error) {
      field.current?.focus()
      return
    }
    busy.current = true
    setConnectionError("")
    setState({ status: "pending", id: "starting", mode, updatedAt: Date.now() })
    const request = ++generation.current
    try {
      const next = await message({ type: "scan:start", mode, input })
      if (mounted.current && request === generation.current) setState(next)
    } catch (error) {
      if (mounted.current && request === generation.current) {
        setState({ status: "idle" })
        setConnectionError(error.message)
      }
    } finally {
      busy.current = false
    }
  }

  return (
    <main
      className={
        surface === "sidepanel" ? "sidepanel-surface" : "popup-surface"
      }>
      <header>
        <span className="brand-mark">
          <img src={logo} alt="" />
        </span>
        <span className="brand">
          BhramGuard
          <span className="brand-subtitle">Clarity before you click</span>
        </span>
        <span className="badge">Guest</span>
      </header>
      <section className={`intro ${scanning ? "is-scanning" : ""}`}>
        <div className="intro-copy">
          <span className="capability">Manual scanning</span>
          <h1>
            A closer look.
            <br />A clearer decision.
          </h1>
          <p>Check a message or link before you act.</p>
        </div>
        <div className="scan-emblem" aria-hidden="true">
          <span className="orbit" />
          <span className="emblem-core">
            <ScanIcon kind="shield" />
          </span>
        </div>
      </section>
      <form
        className="scan-panel"
        onSubmit={(event) => {
          event.preventDefault()
          void scan()
        }}
        noValidate>
        <fieldset disabled={!ready || scanning}>
          <legend className="sr-only">Content to inspect</legend>
          <div className="modes" role="group" aria-label="Input type">
            {(["message", "link"] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => {
                  reset()
                  setMode(value)
                  setInput("")
                }}>
                <ScanIcon kind={value} />
                {value === "message" ? "Message" : "Link"}
              </button>
            ))}
          </div>
          <label htmlFor="scan-input">
            {mode === "message"
              ? "Paste a suspicious message"
              : "Paste a link to inspect"}
          </label>
          <textarea
            ref={field}
            id="scan-input"
            value={input}
            rows={mode === "message" ? 3 : 2}
            spellCheck={false}
            aria-invalid={!!validation}
            aria-describedby={
              validation ? "input-error input-hint" : "input-hint"
            }
            placeholder={
              mode === "message"
                ? "An unexpected request, an urgent offer…"
                : "https://example.com"
            }
            onChange={(event) => {
              reset()
              setInput(event.target.value)
            }}
          />
          <div className="input-meta" id="input-hint">
            <span>No account required</span>
            <span>
              {Array.from(input).length.toLocaleString()} /{" "}
              {limit.toLocaleString()}
            </span>
          </div>
          {validation && (
            <p id="input-error" className="validation" role="alert">
              {validation}
            </p>
          )}
          <button className="primary scan-button" type="submit">
            <span>
              {!ready
                ? "Restoring scan…"
                : scanning
                  ? "Scanning…"
                  : state.status === "error" || connectionError
                    ? "Retry scan"
                    : "Scan now"}
            </span>
            <ScanIcon kind="arrow" />
          </button>
          <p className="submission-note">
            Only your pasted input is sent for analysis.
          </p>
        </fieldset>
      </form>
      {surface === "popup" && (
        <div className="panel-option">
          <button type="button" className="panel-open" onClick={openSidePanel}>
            <ScanIcon kind="arrow" />
            <span>Open side panel</span>
          </button>
          <span>Keep your scanner beside the page.</span>
          {input.trim() && (
            <span>Your unsubmitted draft stays in this popup.</span>
          )}
          {panelError && (
            <p className="validation" role="alert">
              {panelError}
            </p>
          )}
        </div>
      )}
      <section
        className={`output ${result?.risk_level || ""} ${state.status === "idle" && !connectionError ? "is-empty" : ""} ${connectionError || state.status === "error" ? "has-error" : ""}`}
        aria-live="polite"
        aria-atomic="true"
        aria-busy={scanning}>
        {connectionError ? (
          <>
            <h2>Scan unavailable</h2>
            <p>{connectionError}</p>
          </>
        ) : state.status === "idle" ? (
          <>
            <span className="empty-symbol">
              <ScanIcon kind="shield" />
            </span>
            <div>
              <span className="empty-title">Ready when you are</span>
              <p>Your scan result will appear here.</p>
            </div>
          </>
        ) : null}
        {scanning && (
          <p className="scanning-copy">
            Analyzing your {mode === "message" ? "message" : "link"}. You can
            close this popup and return to your result.
          </p>
        )}
        {state.status === "error" && (
          <>
            <h2>Scan unavailable</h2>
            <p>{state.error}</p>
            <span className="caption">No risk result is available.</span>
          </>
        )}
        {result && (
          <>
            <div className="result-heading">
              <div>
                <span className="caption">
                  {state.status === "result" && state.mode === "link"
                    ? "Link"
                    : "Message"}{" "}
                  scan result
                </span>
                <h2>
                  {result.risk_level[0].toUpperCase() +
                    result.risk_level.slice(1)}{" "}
                  risk
                </h2>
              </div>
              <div className="score">
                {result.risk_score}
                <span>/100</span>
              </div>
            </div>
            <div className="meter" aria-hidden="true">
              <span style={{ width: `${result.risk_score}%` }} />
            </div>
            <p>
              A model risk score, not a safety guarantee. Verify unexpected
              requests through a trusted channel.
            </p>
            <dl className="model-results">
              {result.results.map((row) => (
                <div key={row.kind}>
                  <dt>
                    {row.kind === "text" ? "Message model" : "Link model"}
                    {row.best_model_name && (
                      <span className="caption">{row.best_model_name}</span>
                    )}
                  </dt>
                  <dd>
                    {row.risk_score}/100
                    <span className="caption">
                      {row.label === 1 ? "Flagged" : "Not flagged"}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </section>
      <footer>
        <details>
          <summary>
            Privacy &amp; connection
            <span className="details-plus" aria-hidden="true">
              +
            </span>
          </summary>
          <div className="privacy-content">
            <p>Guest scans are not saved to account history.</p>
            <p>Last result available for 15 minutes this browser session.</p>
            <p>Automatic page scanning is not enabled in this version.</p>
            <span className="api-origin">Service: {API_ORIGIN}</span>
          </div>
        </details>
      </footer>
    </main>
  )
}
export default function IndexPopup() {
  return <Scanner />
}
