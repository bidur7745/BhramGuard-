import { readFile } from "node:fs/promises"
import { createServer } from "node:http"
import { extname, resolve, sep } from "node:path"

const root = resolve("build/chrome-mv3-prod")
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png"
}
createServer(async (request, response) => {
  const file = resolve(
    root,
    "." + new URL(request.url, "http://localhost").pathname
  )
  if (!file.startsWith(root + sep)) {
    response.writeHead(403).end()
    return
  }
  try {
    const body = await readFile(file)
    response
      .writeHead(200, {
        "Content-Type": types[extname(file)] || "application/octet-stream"
      })
      .end(body)
  } catch {
    response.writeHead(404).end()
  }
}).listen(3210, "127.0.0.1")
