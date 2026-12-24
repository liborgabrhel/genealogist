import { createFileResponse } from "remix/response/file"
import { createController } from "remix/router"

import {
  findDocumentFile,
  findPhotoFile,
  type StoredFile,
} from "../../data/files.server.ts"
import { routes } from "../../routes.ts"

export default createController(routes.resources, {
  actions: {
    async document({ db, params, request }) {
      return sendFile(await findDocumentFile(db, params.fileName), request)
    },
    async photo({ db, params, request }) {
      return sendFile(await findPhotoFile(db, params.photoId), request)
    },
  },
})

async function sendFile(stored: StoredFile | null, request: Request) {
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
  response.headers.set(
    "Content-Disposition",
    `inline; filename="${stored.name}"`
  )
  return response
}