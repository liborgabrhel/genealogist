import {
  FormDataParseError,
  MaxFileSizeExceededError,
  MaxHeaderSizeExceededError,
  MaxPartsExceededError,
  MaxTotalSizeExceededError,
} from "remix/form-data-parser"
import { type Middleware } from "remix/router"

import { renderRefusedForm } from "../actions/error-page.tsx"
import { refuseLargePhoto } from "../actions/photos/add-photo.tsx"
import { type AppContext } from "../router.ts"

/**
 * Answers a form `formData()` refused to read with a page that says why. A browser's script draws
 * an HTML answer in place of the page, while any other one would leave the person without a word.
 *
 * @param maxFileSize The limit `formData()` was given, in bytes.
 */
export function refuseForms(maxFileSize: number): Middleware {
  return async (context, next) => {
    try {
      return await next()
    } catch (error) {
      // The middleware above this one has already put the database and `render` there.
      const appContext = context as unknown as AppContext

      // Only the photo form takes a file.
      if (error instanceof MaxFileSizeExceededError) {
        const limit = `${maxFileSize / 1024 / 1024} MB`
        return refuseLargePhoto(appContext, limit)
      }
      if (
        error instanceof MaxTotalSizeExceededError ||
        error instanceof MaxPartsExceededError ||
        error instanceof MaxHeaderSizeExceededError
      ) {
        return renderRefusedForm(appContext, {
          message: "Formulář obsahuje víc, než se dá poslat najednou.",
          status: 413,
        })
      }
      if (error instanceof FormDataParseError) {
        return renderRefusedForm(appContext, {
          message: "Formulář se nepodařilo přečíst.",
          status: 400,
        })
      }
      throw error
    }
  }
}