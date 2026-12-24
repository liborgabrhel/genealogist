import { css, type Handle, type RemixNode } from "remix/component"

import { type DatabaseError } from "../data/database-error.server.ts"
import { ButtonLink } from "../ui/button-link/component.tsx"
import { PageBody } from "../ui/page-body/component.tsx"
import { PageHeader } from "../ui/page-header/component.tsx"
import { PageTitle } from "../ui/page-title/component.tsx"
import { Page } from "../ui/page/component.tsx"
import { Document } from "./document.tsx"

const cardStyle = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifySelf: "center",
  gap: "var(--space-3)",
  width: "100%",
  maxWidth: "480px",
  padding: "var(--space-6) var(--space-4)",
  border: "1px solid var(--danger-line)",
  borderRadius: "var(--radius-card)",
  backgroundColor: "var(--bg-surface-raised)",
  color: "var(--text-secondary)",
  textAlign: "center",
  "& > p": { maxWidth: "44ch", margin: 0, overflowWrap: "anywhere" },
  "& > pre": {
    maxWidth: "100%",
    margin: 0,
    padding: "var(--space-2) var(--space-3)",
    border: "1px solid var(--bg-subtle)",
    borderRadius: "var(--radius-node-man)",
    backgroundColor: "var(--bg-canvas)",
    color: "var(--text-muted)",
    font: "var(--type-signature)",
    overflowWrap: "anywhere",
    textAlign: "start",
    whiteSpace: "pre-wrap",
  },
})

const markStyle = css({
  display: "grid",
  placeItems: "center",
  width: "44px",
  height: "44px",
  borderRadius: "var(--radius-round)",
  backgroundColor: "var(--danger-subtle)",
  color: "var(--danger)",
  font: "var(--type-title)",
})

type FailurePageProps = {
  /** What happened in a sentence. */
  children: RemixNode
  /** What the machine says, under the sentence. */
  details?: string
  retryHref: string
  title: string
}

function FailurePage(handle: Handle<FailurePageProps>) {
  return () => {
    const { children, details, retryHref, title } = handle.props
    return (
      <Document title={title}>
        <Page>
          <PageHeader>
            <PageTitle>{title}</PageTitle>
          </PageHeader>
          <PageBody>
            <div mix={cardStyle}>
              <span aria-hidden="true" mix={markStyle}>
                !
              </span>
              <p>{children}</p>
              {details !== undefined && <pre>{details}</pre>}
              <ButtonLink href={retryHref} variant="failure">
                Zkusit znovu
              </ButtonLink>
            </div>
          </PageBody>
        </Page>
      </Document>
    )
  }
}

type DatabaseErrorPageProps = {
  databaseName: string
  error: DatabaseError
  retryHref: string
}

/** A page whose database cannot be used, with what SQLite said (10c). */
export function DatabaseErrorPage(handle: Handle<DatabaseErrorPageProps>) {
  return () => {
    const { databaseName, error, retryHref } = handle.props
    return (
      <FailurePage
        details={error.code}
        retryHref={retryHref}
        title="Databáze není dostupná"
      >
        Soubor <code>{databaseName}</code>{" "}
        {error.kind === "unusable"
          ? "se nedá použít."
          : "je zamčený jiným procesem, nebo byl přesunut. Data se nezměnila."}
      </FailurePage>
    )
  }
}

type UnexpectedErrorPageProps = {
  /** The error itself, in development alone. */
  details?: string
  retryHref: string
}

/** A page that failed for a reason nobody foresaw. */
export function UnexpectedErrorPage(handle: Handle<UnexpectedErrorPageProps>) {
  return () => (
    <FailurePage {...handle.props} title="Něco se pokazilo">
      Nastala neočekávaná chyba.
    </FailurePage>
  )
}