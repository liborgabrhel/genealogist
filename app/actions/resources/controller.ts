import { createController } from "remix/router"

import { findDocumentFile, findPhotoFile } from "../../data/files.server.ts"
import { routes } from "../../routes.ts"
import { sendFile } from "./send-file.ts"

export default createController(routes.resources, {
  actions: {
    async document({ database, params, request }) {
      return sendFile(
        await findDocumentFile(database, params.fileName),
        request
      )
    },
    async photo({ database, params, request }) {
      return sendFile(await findPhotoFile(database, params.photoId), request)
    },
  },
})