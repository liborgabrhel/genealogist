import { createController } from "remix/router"

import { findDocumentFile, findPhotoFile } from "../../data/files.server.ts"
import { routes } from "../../routes.ts"
import { sendFile } from "./send-file.ts"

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