import { createGenealogist } from "./genealogist.server.ts"

const ORIGIN = "http://localhost"

/** Starts the app for a test, on an empty database in memory unless it is given a file. */
export async function startTestApp(databasePath = ":memory:") {
  const app = await createGenealogist({
    DATABASE_PATH: databasePath,
    NODE_ENV: "test",
  })

  const request = (path: string, init?: RequestInit) => {
    const headers = new Headers({ Accept: "text/html", Origin: ORIGIN })
    for (const [name, value] of new Headers(init?.headers)) {
      headers.set(name, value)
    }
    return app.fetch(new Request(new URL(path, ORIGIN), { ...init, headers }))
  }

  return {
    close: () => app.close(),
    get: (path: string, headers?: Record<string, string>) =>
      request(path, { headers }),
    post: (
      path: string,
      body: FormData | URLSearchParams | string,
      headers?: Record<string, string>
    ) => request(path, { method: "POST", body, headers }),
  }
}