import { serve } from "remix/node-fetch-server"

import { CONTROLS_PATH, createFakeApp } from "../app/fake/fake-app.server.ts"

/*
 * `npm run app:fake`: the app on made-up data in memory, with its controls at `/_fake`. It is
 * started without `--env-file`, so the path of a real database never reaches it, and listens on
 * 127.0.0.1 alone, because the controls are open to anybody who can ask.
 */

const { NODE_ENV } = process.env
// The rest of the app takes an unset NODE_ENV for production too.
if (NODE_ENV !== "development" && NODE_ENV !== "test") {
  console.error("The fake app never runs as production: npm run app:fake")
  process.exit(1)
}

const hostname = "127.0.0.1"
const port = Number.parseInt(process.env.PORT || "44510", 10)

const app = await createFakeApp({ nodeEnv: NODE_ENV })
const server = await serve({
  hostname,
  port,
  async fetch(request) {
    try {
      return await app.fetch(request)
    } catch (error) {
      console.error(error)
      return new Response("Internal Server Error", { status: 500 })
    }
  },
})

const origin = `http://${hostname}:${server.port}`
console.log(`Fake app on ${origin}`)
console.log(`  controls: ${origin}${CONTROLS_PATH}`)

async function stop() {
  await server.stop(true)
  await app.close()
  process.exit(0)
}

process.once("SIGINT", () => void stop())
process.once("SIGTERM", () => void stop())