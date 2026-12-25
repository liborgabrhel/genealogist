import { css, type Handle } from "remix/component"

import {
  type PersonList,
  type PersonListRow,
  type PersonListView,
  PERSONS_ON_PAGE,
} from "../../data/person-list.server.ts"
import { routes } from "../../routes.ts"
import { Pagination } from "../../ui/pagination/component.tsx"
import { PersonName } from "../../ui/person-name/component.tsx"
import { PersonState } from "../../ui/person-state/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { SortLink } from "../../ui/sort-link/component.tsx"
import { writeNumber } from "../../utils/count-text.ts"
import { writeLifeYears } from "../../utils/life-years.ts"
import { ParentsCell } from "./parents-cell.tsx"
import { hrefToList, toSearchParams } from "./persons-view.ts"

type SortColumn = {
  label: string
  sort: PersonListView["sort"]
  /** What sorting by it does, from the first and from the last. */
  outcomes: [ascending: string, descending: string]
}

const SORT_COLUMNS: SortColumn[] = [
  {
    label: "Jméno",
    sort: "name",
    outcomes: ["seřadit od A do Z", "seřadit od Z do A"],
  },
  {
    label: "Roky",
    sort: "birth",
    outcomes: [
      "seřadit podle roku narození vzestupně",
      "seřadit podle roku narození sestupně",
    ],
  },
]

/* The columns fit from 900 px up; a narrower list has the same cells stacked in each row (12n). */
const listStyle = css({
  containerType: "inline-size",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-card)",
  backgroundColor: "var(--bg-surface)",
  overflow: "clip",
})

const tableStyle = css({ display: "block" })

const groupStyle = css({ display: "block" })

const COLUMNS = {
  display: "grid",
  gridTemplateColumns:
    "minmax(220px, 420px) 144px 132px minmax(140px, 190px) minmax(180px, 1fr)",
  alignItems: "center",
  gap: "var(--space-3)",
}

const headStyle = css({
  display: "flex",
  alignItems: "center",
  gap: "0 14px",
  padding: "0 var(--space-3)",
  backgroundColor: "var(--bg-subtle)",
  color: "var(--text-secondary)",
  font: "var(--type-group)",
  letterSpacing: "0.1em",
  textAlign: "left",
  textTransform: "uppercase",
  "& > *": { padding: 0, font: "inherit" },
  "& > td": {
    font: "var(--type-hint)",
    letterSpacing: "normal",
    textTransform: "none",
  },
  "& > th:not(:has(a))": { display: "none" },
  "@container (width >= 900px)": {
    ...COLUMNS,
    minHeight: "40px",
    padding: "0 18px",
    "& > td": { display: "none" },
    "& > th:not(:has(a))": { display: "block" },
  },
})

const rowStyle = css({
  position: "relative",
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-1) var(--space-3)",
  padding: "10px var(--space-3) var(--space-3) 52px",
  borderTop: "1px solid var(--bg-inset)",
  "&:has(a:hover)": { backgroundColor: "var(--bg-inset)" },
  "&:has(a:focus-visible)": {
    outline: "3px solid var(--focus-ring)",
    outlineOffset: "-3px",
  },
  "& > td": { minWidth: 0, padding: 0 },
  // The avatar stands in the padding, and the rest under the name.
  "& > td:first-child": { flex: "1 1 calc(100% + 40px)", marginLeft: "-40px" },
  "@container (width >= 900px)": {
    ...COLUMNS,
    padding: "10px 18px",
    "& > td:first-child": { marginLeft: 0 },
  },
})

const yearsStyle = css({
  fontVariantNumeric: "tabular-nums",
  "&[data-is-incomplete]": { color: "var(--warning-strong)" },
})

const placeStyle = css({
  color: "var(--text-secondary)",
  overflowWrap: "anywhere",
  "&[data-is-missing]": { color: "var(--text-muted)" },
})

/**
 * The persons of one page (12k). The roles are written down, because a browser forgets that a table
 * is one once it is not displayed as one.
 */
export function PersonsTable(handle: Handle<{ persons: PersonList }>) {
  return () => {
    const { foundCount, pageCount, rows, view } = handle.props.persons
    const first = (view.page - 1) * PERSONS_ON_PAGE + 1
    return (
      <div mix={listStyle}>
        <table aria-label="Osoby" mix={tableStyle} role="table">
          <thead mix={groupStyle} role="rowgroup">
            <tr mix={headStyle} role="row">
              <td aria-hidden="true">Řadit</td>
              {SORT_COLUMNS.map((column) => renderSortColumn(column, view))}
              <th role="columnheader" scope="col">
                Stav
              </th>
              <th role="columnheader" scope="col">
                Místo narození
              </th>
              <th role="columnheader" scope="col">
                Rodiče
              </th>
            </tr>
          </thead>
          <tbody mix={groupStyle} role="rowgroup">
            {rows.map((person) => renderPerson(person, view))}
          </tbody>
        </table>
        {pageCount > 1 && (
          <Pagination
            hrefToPage={(page) => hrefToList(view, { page })}
            label="Strany seznamu"
            page={view.page}
            pageCount={pageCount}
          >
            {writeNumber(first)}–{writeNumber(first + rows.length - 1)} z{" "}
            {writeNumber(foundCount)}
          </Pagination>
        )}
      </div>
    )
  }
}

function renderSortColumn(
  { label, outcomes, sort }: SortColumn,
  view: PersonListView
) {
  const isCurrent = view.sort === sort
  const isDescending = isCurrent && !view.isDescending
  const direction = view.isDescending ? "descending" : "ascending"
  return (
    <th
      aria-sort={isCurrent ? direction : undefined}
      key={sort}
      role="columnheader"
      scope="col"
    >
      <SortLink
        direction={isCurrent ? direction : undefined}
        href={hrefToList(view, { isDescending, sort })}
        outcome={outcomes[isDescending ? 1 : 0]}
      >
        {label}
      </SortLink>
    </th>
  )
}

function renderPerson(person: PersonListRow, view: PersonListView) {
  const { first_name, gender, id, life, parents, role } = person
  const years = writeLifeYears(life)
  const place = life.birth?.place ?? null
  const description =
    first_name === null ? (role ?? "křestní jméno neuvedeno") : undefined
  return (
    <tr data-pressable="" data-rmx-key={id} key={id} mix={rowStyle} role="row">
      <td role="cell">
        <PersonName
          description={description}
          href={routes.persons.edit.href(
            { personId: id },
            { searchParams: toSearchParams(view) }
          )}
          isLiving={life.state.kind === "living"}
          opensDialog
          person={person}
        />
      </td>
      <td
        data-is-incomplete={years.isIncomplete ? "" : undefined}
        mix={yearsStyle}
        role="cell"
      >
        <span aria-hidden="true">{years.text}</span>
        <span mix={hiddenTextStyle}>{years.spoken}</span>
      </td>
      <td role="cell">
        <PersonState gender={gender} state={life.state} />
      </td>
      <td
        data-is-missing={place === null ? "" : undefined}
        mix={placeStyle}
        role="cell"
      >
        {place ?? "místo neuvedeno"}
      </td>
      <ParentsCell parents={parents} />
    </tr>
  )
}