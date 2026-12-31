import { spawnSync } from "node:child_process"

for (const args of [
  ["scripts/plasmo.mjs", "build"],
  ["node_modules/@playwright/test/cli.js", "test"]
]) {
  const result = spawnSync(process.execPath, args, {
    stdio: "inherit",
    env: { ...process.env, BHRAMGUARD_API_ORIGIN: "http://127.0.0.1:3211" }
  })
  if (result.status !== 0) process.exit(result.status || 1)
}
