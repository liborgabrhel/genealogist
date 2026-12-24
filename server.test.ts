import { spawn, type ChildProcess } from "node:child_process"
import { once } from "node:events"
import { connect } from "node:net"
import { networkInterfaces } from "node:os"
import { createInterface } from "node:readline"
import { fileURLToPath } from "node:url"

import * as assert from "remix/assert"
import { afterEach, describe, it } from "remix/test"

const ROOT = fileURLToPath(new URL(".", import.meta.url))

describe("the production server", () => {
  let server: ChildProcess | undefined

  afterEach(async () => {
    if (!server || server.exitCode !== null) return
    const hasExited = once(server, "exit")
    server.kill()
    await hasExited
  })

  /** Starts `server.ts` on a free port, with a database in memory, and resolves with the port. */
  async function start(host?: string): Promise<number> {
    const { HOST: _host, REMIX_NODE_HMR: _hmr, ...inherited } = process.env
    server = spawn(
      process.execPath,
      ["--import", "remix/node-tsx", "server.ts"],
      {
        cwd: ROOT,
        env: {
          ...inherited,
          ...(host === undefined ? {} : { HOST: host }),
          DATABASE_PATH: ":memory:",
          NODE_ENV: "production",
          PORT: "0",
        },
        stdio: ["ignore", "pipe", "inherit"],
      }
    )

    for await (const line of createInterface({ input: server.stdout! })) {
      const port = /^Server listening on .*:(\d+)$/.exec(line)?.[1]
      if (port) return Number(port)
    }
    throw new Error("The server ended before it listened")
  }

  it("answers this computer alone", async () => {
    const port = await start()

    assert.ok(await isAnswering("127.0.0.1", port))
    // `::1` stands in for the network on a computer that is not connected to one.
    for (const address of ["::1", ...networkAddresses()]) {
      assert.ok(!(await isAnswering(address, port)), address)
    }
  })

  it("takes an empty HOST for none", async () => {
    const port = await start("")

    assert.ok(await isAnswering("127.0.0.1", port))
    assert.ok(!(await isAnswering("::1", port)))
  })

  it("listens where HOST says", async () => {
    const port = await start("::1")

    assert.ok(await isAnswering("::1", port))
    assert.ok(!(await isAnswering("127.0.0.1", port)))
  })
})

/** The addresses other computers would reach this one at. */
function networkAddresses(): string[] {
  return Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter(({ family, internal }) => family === "IPv4" && !internal)
    .map(({ address }) => address)
}

function isAnswering(host: string, port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host, port, timeout: 2000 })
    const finish = (isConnected: boolean) => {
      socket.destroy()
      resolve(isConnected)
    }
    socket.once("connect", () => finish(true))
    socket.once("error", () => finish(false))
    socket.once("timeout", () => finish(false))
  })
}