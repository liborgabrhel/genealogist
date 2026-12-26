import { css, type Handle } from "remix/component"

import { type PersonListView } from "../../data/person-list.server.ts"
import { type Relative } from "../../data/relationships.server.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { LinkRow } from "./link-row.tsx"
import { hrefToRelationships } from "./persons-view.ts"

type Props = {
  /** The form of a new relationship to the person. */
  formHref: string
  /** Whose overview it is. */
  personName: string
  /** Who is written down as a sibling. */
  relative: Relative
  view: PersonListView
}

const doubtStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-2)",
  paddingLeft: "10px",
  borderLeft: "2px solid var(--warning)",
  color: "var(--text-muted)",
  font: "var(--type-hint)",
  "& p": { maxWidth: "68ch", margin: 0 },
  "& > ul": {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: "var(--space-2)",
    margin: 0,
    padding: 0,
    listStyle: "none",
  },
  "& li": {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: "var(--space-1)",
  },
  "& strong": { color: "var(--text-primary)", fontWeight: 600 },
})

/**
 * Two parts of the archive say something else of the two, and only the reader can know which is right,
 * so both ways out weigh the same (14aa).
 */
export function SiblingDoubt(handle: Handle<Props>) {
  return () => {
    const { formHref, personName, relative, view } = handle.props
    const { first_name, id, last_name, note } = relative
    return (
      <div mix={doubtStyle}>
        <p>
          V archivu jsou zapsaní jako sourozenci. Podle rodičů ale vycházejí
          jako nevlastní sourozenci. Zkontroluj, co platí.
        </p>
        {/* Safari takes a list without marks for no list. */}
        <ul role="list">
          <li>
            <p>
              <strong>Pokud mají společného rodiče,</strong> přidej ho tam, kde
              chybí.
            </p>
            <LinkRow>
              <a data-rmx-reset-scroll="manual" href={formHref}>
                Přidat vztah k osobě {personName}
              </a>
              <a href={hrefToRelationships(id, view)}>
                Upravit vztahy osoby {writePersonName(first_name, last_name)}
              </a>
            </LinkRow>
          </li>
          <li>
            <p>
              <strong>Pokud společného rodiče nemají,</strong> smaž zapsaný
              vztah „Sourozenec“.{" "}
              {note !== null && "Smaže se i jeho poznámka. "}Archiv je pak ukáže
              jako nevlastní sourozence.
            </p>
          </li>
        </ul>
      </div>
    )
  }
}