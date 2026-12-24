/**
 * Fetches a page for `run()`, which draws a page of a 4xx answer but throws on any 5xx and on no
 * answer at all: the address would change and the old page stay, without a word about what
 * happened. So a failed answer is handed over as one that is drawn.
 */
export async function fetchPage(
  url: string,
  init: RequestInit
): Promise<Response> {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch (error) {
    // The person went elsewhere before the answer came.
    if (init.signal?.aborted) throw error
    return toErrorPage("Server neodpověděl. Zkus to za chvíli znovu.")
  }

  if (response.status < 500) return response
  if (!response.headers.get("Content-Type")?.startsWith("text/html")) {
    return toErrorPage("Nastala neočekávaná chyba.")
  }
  return withUrl(
    new Response(response.body, { headers: response.headers, status: 400 }),
    response
  )
}

/** @param message A sentence of ours; it goes into the page as it is. */
function toErrorPage(message: string): Response {
  return new Response(
    `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Genealogist</title></head><body><h1>Něco se pokazilo</h1><p>${message}</p></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" }, status: 400 }
  )
}

/** Keeps where a redirect led, which a response made by hand forgets. */
function withUrl(response: Response, original: Response): Response {
  return Object.defineProperties(response, {
    redirected: { value: original.redirected },
    url: { value: original.url },
  })
}