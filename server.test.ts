import { spawn, type ChildProcess } from "node:child_process"
import { once } from "node:events"
import { connect, createServer, type AddressInfo } from "node:net"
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

  /** Starts `server.ts` on the port, with a database in memory, and resolves once it listens. */
  async function start(port: number, host?: string): Promise<void> {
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
          PORT: String(port),
        },
        stdio: ["ignore", "pipe", "inherit"],
      }
    )

    for await (const line of createInterface({ input: server.stdout! })) {
      if (line.startsWith("Server listening on ")) return
    }
    throw new Error("The server ended before it listened")
  }

  it("answers this computer alone", async () => {
    // `::1` stands in for the network on a computer that is not connected to one.
    const others = ["::1", ...networkAddresses()]
    const port = await findSilentPort(others)
    await start(port)

    assert.ok(await isAnswering("127.0.0.1", port))
    assert.deepEqual(await findAnswering(others, port), [])
  })

  it("takes an empty HOST for none", async () => {
    const port = await findSilentPort(["::1"])
    await start(port, "")

    assert.ok(await isAnswering("127.0.0.1", port))
    assert.ok(!(await isAnswering("::1", port)))
  })

  it("listens where HOST says", async () => {
    const port = await findSilentPort(["::1"])
    await start(port, "::1")

    assert.ok(await isAnswering("::1", port))
    assert.ok(!(await isAnswering("127.0.0.1", port)))
  })
})

/**
 * A port free on `127.0.0.1` where none of the addresses answers either. The system gives out a port
 * free on one address alone, and another program may hold the same one on the next.
 */
async function findSilentPort(addresses: string[]): Promise<number> {
  for (;;) {
    const probe = createServer().listen(0, "127.0.0.1")
    await once(probe, "listening")
    const { port } = probe.address() as AddressInfo
    probe.close()
    await once(probe, "close")

    if ((await findAnswering(addresses, port)).length === 0) return port
  }
}

/** Asked at once, because a firewall may leave each of them without an answer until the timeout. */
async function findAnswering(
  addresses: string[],
  port: number
): Promise<string[]> {
  const answers = await Promise.all(
    addresses.map((address) => isAnswering(address, port))
  )
  return addresses.filter((_address, index) => answers[index])
}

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