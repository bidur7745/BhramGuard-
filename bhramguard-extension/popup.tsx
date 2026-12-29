import logo from "data-base64:~assets/brand.png"
import { useEffect, useRef, useState } from "react"

import "./style.css"

const examples = {
  low: {
    label: "Low risk",
    score: 12,
    detail:
      "An example of a low-risk result. A low score is not a guarantee of safety."
  },
  medium: {
    label: "Medium risk",
    score: 46,
    detail: "An example worth a closer look. Verify the sender before acting."
  },
  high: {
    label: "High risk",
    score: 78,
    detail:
      "An example of a high-risk result. Verify requests through a trusted channel."
  },
  critical: {
    label: "Critical risk",
    score: 96,
    detail:
      "An example of a critical-risk result. Pause before sharing information or opening links."
  }
}
type Scenario = keyof typeof examples | "unavailable"
type Status = "idle" | "scanning" | "result" | "error"

function IndexPopup() {
  const [mode, setMode] = useState<"message" | "link">("message")
  const [input, setInput] = useState("")
  const [scenario, setScenario] = useState<Scenario>("high")
  const [status, setStatus] = useState<Status>("idle")
  const [validation, setValidation] = useState("")
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const busy = useRef(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const result = examples[scenario === "unavailable" ? "high" : scenario]
  useEffect(() => () => clearTimeout(timer.current), [])

  function reset() {
    clearTimeout(timer.current)
    busy.current = false
    setStatus("idle")
    setValidation("")
  }
  function scan() {
    if (busy.current) return
    let error = ""
    if (!input.trim())
      error = `Enter a ${mode === "message" ? "message" : "link"} first.`
    else if (input.length > 5000)
      error = "Keep your preview input under 5,000 characters."
    else if (mode === "link") {
      try {
        const url = new URL(input.trim())
        if (
          !["https:", "http:"].includes(url.protocol) ||
          !url.hostname ||
          url.username ||
          url.password
        )
          throw new Error()
      } catch {
        error = "Enter a complete http:// or https:// link without credentials."
      }
    }
    setValidation(error)
    if (error) {
      field.current?.focus()
      return
    }
    busy.current = true
    setStatus("scanning")
    timer.current = setTimeout(() => {
      busy.current = false
      setStatus(scenario === "unavailable" ? "error" : "result")
    }, 750)
  }
  return (
    <main>
      <header>
        <span className="brand-mark">
          <img src={logo} alt="" />
        </span>
        <span className="brand">BhramGuard</span>
        <span className="badge">Preview</span>
      </header>
      <section className="intro">
        <h1>Pause. Inspect. Decide.</h1>
        <p>A closer look before your next click.</p>
      </section>
      <aside className="notice">
        <span className="dot" />
        Interactive preview. Nothing is sent or analyzed.
      </aside>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          scan()
        }}
        noValidate>
        <fieldset disabled={status === "scanning"}>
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
            rows={mode === "message" ? 4 : 2}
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
            <span>Local preview only</span>
            <span>{input.length.toLocaleString()} / 5,000</span>
          </div>
          {validation && (
            <p id="input-error" className="validation" role="alert">
              {validation}
            </p>
          )}
          <div className="scenario">
            <label htmlFor="scenario">Example outcome</label>
            <select
              id="scenario"
              value={scenario}
              onChange={(event) => {
                reset()
                setScenario(event.target.value as Scenario)
              }}>
              <option value="low">Low risk</option>
              <option value="medium">Medium risk</option>
              <option value="high">High risk</option>
              <option value="critical">Critical risk</option>
              <option value="unavailable">Service unavailable</option>
            </select>
          </div>
          <button className="primary" type="submit">
            {status === "scanning"
              ? "Preparing example…"
              : status === "error"
                ? "Retry preview"
                : "Preview scan"}
          </button>
        </fieldset>
      </form>
      <section
        className={`output ${status === "result" ? scenario : ""}`}
        aria-live="polite"
        aria-atomic="true"
        aria-busy={status === "scanning"}>
        {status === "idle" && <p>Your example result will appear here.</p>}
        {status === "scanning" && <p>Preparing your selected example…</p>}
        {status === "error" && (
          <>
            <h2>Service unavailable</h2>
            <p>
              This is a simulated error, not a risk result. Choose another
              example outcome to preview a successful scan.
            </p>
          </>
        )}
        {status === "result" && (
          <>
            <div className="result-heading">
              <div>
                <span className="caption">Example result</span>
                <h2>{result.label}</h2>
              </div>
              <div className="score">
                {result.score}
                <span>/100</span>
              </div>
            </div>
            <div className="meter" aria-hidden="true">
              <span style={{ width: `${result.score}%` }} />
            </div>
            <p>{result.detail}</p>
            <span className="caption">
              Sample score · unrelated to your input
            </span>
          </>
        )}
      </section>
      <footer>
        Built for a more thoughtful click.<span>Phase 1 · Local preview</span>
      </footer>
    </main>
  )
}
export default IndexPopup
