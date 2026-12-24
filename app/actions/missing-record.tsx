import { css } from "remix/component"

import { type AppContext } from "../router.ts"
import { routes } from "../routes.ts"
import { PageBody } from "../ui/page-body/component.tsx"
import { PageHeader } from "../ui/page-header/component.tsx"
import { PageTitle } from "../ui/page-title/component.tsx"
import { Page } from "../ui/page/component.tsx"
import { Document } from "./document.tsx"

const RECORDS = {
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

/** Answers an address of a record that is not in the archive, with a way back to its list (10c). */
export function renderMissingRecord(
  { render }: Pick<AppContext, "render">,
  record: { id: string; kind: keyof typeof RECORDS }
) {
  const { back, href, title } = RECORDS[record.kind]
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

/** The two ends of an id, enough to tell it from another. */
function shortenId(id: string): string {
  return id.length > 10 ? `${id.slice(0, 4)}…${id.slice(-3)}` : id
}