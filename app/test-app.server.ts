import { createGenealogist } from "./genealogist.server.ts"

const ORIGIN = "http://localhost"

/** Starts the app for a test on an empty database in memory. */
export async function startTestApp() {
  const app = await createGenealogist({
    DATABASE_PATH: ":memory:",
    NODE_ENV: "test",
  })

  const request = (path: string, init?: RequestInit) =>
    app.fetch(
      new Request(new URL(path, ORIGIN), {
        ...init,
        headers: { Accept: "text/html", Origin: ORIGIN },
      })
    )

  return {
    close: () => app.close(),
    get: (path: string) => request(path),
    post: (path: string, body: FormData | URLSearchParams) =>
      request(path, { method: "POST", body }),
  }
}