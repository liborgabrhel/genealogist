import { html } from "remix/html-template"
import { createHtmlResponse } from "remix/response/html"

import { type AppContext } from "../router.ts"
import { PageBody } from "../ui/page-body/component.tsx"
import { PageHeader } from "../ui/page-header/component.tsx"
import { PageTitle } from "../ui/page-title/component.tsx"
import { Page } from "../ui/page/component.tsx"
import { Document } from "./document.tsx"

/** Answers an address no route matches. */
export function renderNotFound(
  context: Pick<AppContext, "render" | "request">
) {
  // Only a person opening a page needs one; a script or an image gets the bare answer.
  if (!context.request.headers.get("Accept")?.includes("text/html")) {
    return new Response("Not Found", { status: 404 })
  }
  return context.render(
    <Document title="Stránka neexistuje">
      <Page>
        <PageHeader>
          <PageTitle>Stránka neexistuje</PageTitle>
        </PageHeader>
        <PageBody>
          <p>Na této adrese nic není. Odkaz je možná chybný nebo zastaralý.</p>
        </PageBody>
      </Page>
    </Document>,
    { status: 404 }
  )
}

/** Answers a form that could not be read, whose page cannot show what was typed either. */
export function renderRefusedForm(
  context: Pick<AppContext, "render">,
  options: { message: string; status: number }
) {
  return context.render(
    <Document title="Formulář se neuložil">
      <Page>
        <PageHeader>
          <PageTitle>Formulář se neuložil</PageTitle>
        </PageHeader>
        <PageBody>
          <p>{options.message}</p>
        </PageBody>
      </Page>
    </Document>,
    { status: options.status }
  )
}

/**
 * Answers an error the router let through. The page stands on nothing of the app's, which may be
 * what failed, and says what happened only in development.
 */
export function renderError(
  error: unknown,
  options: { isDevelopment: boolean }
) {
  const isDetailed = options.isDevelopment && error instanceof Error
  return createHtmlResponse(
    html`<html lang="cs">
      <head>
        <meta charset="utf-8" />
        <title>Genealogist</title>
      </head>
      <body>
        <h1>Něco se pokazilo</h1>
        <p>${isDetailed ? error.message : "Nastala neočekávaná chyba."}</p>
        ${isDetailed ? html`<pre>${error.stack ?? ""}</pre>` : ""}
      </body>
    </html>`,
    { status: 500 }
  )
}