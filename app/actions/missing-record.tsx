import { css } from "remix/component"

import { type AppContext } from "../router.ts"
import { routes } from "../routes.ts"
import { PageBody } from "../ui/page-body/component.tsx"
import { PageHeader } from "../ui/page-header/component.tsx"
import { PageTitle } from "../ui/page-title/component.tsx"
import { Page } from "../ui/page/component.tsx"
import { shortenId } from "../utils/shorten-id.ts"
import { Document } from "./document.tsx"

const RECORDS = {
  // Its address says whose page it was opened from.
  event: {
    back: "Zpět na stránku osoby",
    href: undefined,
    title: "Událost neexistuje",
  },
  person: {
    back: "Zpět na seznam osob",
    href: routes.persons.index.href(),
    title: "Osoba neexistuje",
  },
  photo: {
    back: "Zpět na seznam fotek",
    href: routes.photos.index.href(),
    title: "Fotka neexistuje",
  },
  // Nothing says whose it was, so the way back is to everybody.
  relationship: {
    back: "Zpět na seznam osob",
    href: routes.persons.index.href(),
    title: "Vztah neexistuje",
  },
}

const cardStyle = css({
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifySelf: "center",
  gap: "var(--space-2)",
  width: "100%",
  maxWidth: "480px",
  padding: "var(--space-4) var(--space-3)",
  border: "1px dashed var(--border-default)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-surface-raised)",
  textAlign: "center",
  "& > p": { maxWidth: "44ch", margin: 0, color: "var(--text-muted)" },
  "& > a": { font: "var(--type-label)" },
})

type MissingRecord =
  | { id: string; kind: Exclude<keyof typeof RECORDS, "event"> }
  | { href: string; id: string; kind: "event" }

/** Answers an address of a record that is not in the archive, with a way back to its list (10c). */
export function renderMissingRecord(
  { render }: Pick<AppContext, "render">,
  record: MissingRecord
) {
  const { back, title } = RECORDS[record.kind]
  const href = record.kind === "event" ? record.href : RECORDS[record.kind].href
  return render(
    <Document title={title}>
      <Page>
        <PageHeader>
          <PageTitle>{title}</PageTitle>
        </PageHeader>
        <PageBody>
          <div mix={cardStyle}>
            <p>
              Záznam <code>{shortenId(record.id)}</code> byl smazán, nebo odkaz
              míří jinam.
            </p>
            <a href={href}>{back}</a>
          </div>
        </PageBody>
      </Page>
    </Document>,
    { status: 404 }
  )
}