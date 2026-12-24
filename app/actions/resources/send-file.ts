import { createFileResponse } from "remix/response/file"

import { type StoredFile } from "../../data/files.server.ts"

/** What a browser shows without running anything from it, so it may open in place. */
const INLINE_TYPES = new Set([
  "application/pdf",
  "image/avif",
  "image/gif",
  "image/jpeg",
  "image/png",
  "image/webp",
])

/**
 * Sends a stored file. Its type is whatever the upload claimed, and an SVG or an HTML page opened
 * from this origin could run a script on it, so such a file is downloaded and sandboxed. An
 * `<img>` draws an SVG all the same.
 */
export async function sendFile(stored: StoredFile | null, request: Request) {
  if (stored === null) return new Response("Not Found", { status: 404 })

  const file = new File([stored.content], stored.name, {
    type: stored.contentType,
  })
  const response = await createFileResponse(file, request, {
    // A year: the file behind an address never changes.
    cacheControl: "public, max-age=31536000, immutable",
    // The database keeps no time of the file, so its content is what tells it apart.
    etag: "strong",
    lastModified: false,
  })

  const isInline = INLINE_TYPES.has(stored.contentType.toLowerCase())
  response.headers.set(
    "Content-Disposition",
    `${isInline ? "inline" : "attachment"}; filename*=UTF-8''${encodeFileName(stored.name)}`
  )
  response.headers.set("X-Content-Type-Options", "nosniff")
  if (!isInline) {
    response.headers.set(
      "Content-Security-Policy",
      "default-src 'none'; style-src 'unsafe-inline'; sandbox"
    )
  }
  return response
}

/** A header holds no letter outside Latin-1, and a quote in a name would end it early. */
function encodeFileName(name: string): string {
  return encodeURIComponent(name).replace(
    /['()*]/g,
    (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`
  )
}