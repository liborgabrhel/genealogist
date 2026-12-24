import { serve } from "remix/node-fetch-server"

import { createGenealogist } from "./app/genealogist.server.ts"

const port = Number.parseInt(process.env.PORT || "3000", 10)
// Set by `hmr.ts`, which runs this server behind its proxy.
const isHmr = process.env.REMIX_NODE_HMR === "1"

const app = await createGenealogist(process.env)
const server = await serve({
  port,
  // In development only the proxy on this machine asks; the network must not reach past it.
  hostname: isHmr ? "127.0.0.1" : undefined,
  trustProxy: isHmr,
  fetch: app.fetch,
})

if (isHmr) {
  const { emitServerReady } = await import("remix/node-hmr/runtime")
  emitServerReady()
}

console.log(
  `Server listening on http://localhost:${process.env.HMR_PROXY_PORT ?? server.port}`
)

let isStopping = false

async function stop() {
  // The second signal, or a developer's first, does not wait for open connections.
  const isForced = isStopping || process.env.NODE_ENV === "development"
  isStopping = true
  await server.stop(isForced)
  await app.close()
  process.exit(0)
}

process.on("SIGINT", () => void stop())
process.on("SIGTERM", () => void stop())