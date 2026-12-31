import { spawn } from "node:child_process"
import { readFile } from "node:fs/promises"

const command = process.argv[2] || "build"
const release = process.argv.includes("--release")
const origin =
  process.env.BHRAMGUARD_API_ORIGIN || (release ? "" : "http://127.0.0.1:8000")
let url
try {
  url = new URL(origin)
} catch {
  throw new Error(
    "Set BHRAMGUARD_API_ORIGIN to the API origin before building a release."
  )
}
if (
  url.origin !== origin ||
  url.username ||
  url.password ||
  (url.protocol !== "https:" &&
    !(
      url.protocol === "http:" &&
      ["127.0.0.1", "localhost"].includes(url.hostname) &&
      !release
    ))
)
  throw new Error(
    "Use an HTTPS origin without a path, query or credentials. Local builds also allow HTTP loopback."
  )
const child = spawn(
  process.execPath,
  ["node_modules/plasmo/dist/index.js", command],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      PLASMO_PUBLIC_API_ORIGIN: origin,
      PLASMO_PUBLIC_API_HOST: `${url.protocol}//${url.hostname}/*`
    }
  }
)
child.on("exit", async (code) => {
  if (code) {
    process.exitCode = code
    return
  }
  if (command === "build") {
    const manifest = JSON.parse(
      await readFile("build/chrome-mv3-prod/manifest.json", "utf8")
    )
    if (
      JSON.stringify(manifest.host_permissions) !==
      JSON.stringify([`${url.protocol}//${url.hostname}/*`])
    )
      throw new Error(
        "Generated API host permission does not match configuration."
      )
  }
})
