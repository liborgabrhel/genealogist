import { isIPv6 } from "node:net"

import { serve } from "remix/node-fetch-server"

import { createGenealogist } from "./app/genealogist.server.ts"

const LOCAL_HOST = "127.0.0.1"

const port = Number.parseInt(process.env.PORT || "3000", 10)
// Set by `hmr.ts`, which runs this server behind its proxy.
const isHmr = process.env.REMIX_NODE_HMR === "1"

// The app has no sign-in: whoever reaches it can read and change the archive. So only this computer
// does unless HOST says otherwise, and behind the proxy of `hmr.ts` nobody else ever does.
const host = isHmr ? LOCAL_HOST : process.env.HOST || LOCAL_HOST

const app = await createGenealogist(process.env)
const server = await serve({
  port,
  hostname: host,
  trustProxy: isHmr,
  fetch: app.fetch,
})

if (isHmr) {
  const { emitServerReady } = await import("remix/node-hmr/runtime")
  emitServerReady()
}

const address = host === LOCAL_HOST ? "localhost" : host
console.log(
  `Server listening on http://${isIPv6(address) ? `[${address}]` : address}:${process.env.HMR_PROXY_PORT ?? server.port}`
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