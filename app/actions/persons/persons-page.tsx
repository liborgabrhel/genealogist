import { css, type Handle, type RemixNode } from "remix/component"

import { type PersonList } from "../../data/person-list.server.ts"
import { routes } from "../../routes.ts"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { EmptyNotice } from "../../ui/empty-notice/component.tsx"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { IconUsers } from "../../ui/icon-users/component.tsx"
import { PageActions } from "../../ui/page-actions/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageSearch } from "../../ui/page-search/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { SearchField } from "../../ui/search-field/component.tsx"
import { writeCount, writeNumber } from "../../utils/public/count-text.ts"
import { Document } from "../document.tsx"
import { PersonsTable } from "./persons-table.tsx"
import { hrefToList, toSearchParams } from "./persons-view.ts"

type Props = {
  /** A `Dialog` over the list. */
  dialog?: RemixNode
  persons: PersonList
  /** The name of the dialog, which is the page then. */
  title?: string
}

const contentStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  width: "100%",
})

const countsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: "2px var(--space-4)",
  margin: 0,
  color: "var(--text-muted)",
  font: "var(--type-hint)",
  fontVariantNumeric: "tabular-nums",
})

/** The list of persons with its search, sorting and pages (12k). All of them are in the address. */
export function PersonsPage(handle: Handle<Props>) {
  return () => {
    const { dialog, persons, title = "Osoby" } = handle.props
    const { foundCount, pageCount, personCount, view } = persons
    const { search, ...parameters } = toSearchParams({ ...view, page: 1 })
    const clearHref = hrefToList(view, { search: "" })
    const add = (
      <ButtonLink
        data-rmx-reset-scroll="manual"
        href={routes.persons.add.href(null, {
          searchParams: toSearchParams(view),
        })}
        variant="primary"
      >
        <IconPlus />
        Přidat osobu
      </ButtonLink>
    )

    return (
      <Document dialog={dialog} title={title}>
        <Page>
          <PageHeader>
            <PageTitle>Osoby</PageTitle>
            {personCount > 0 && (
              <PageSearch>
                <SearchField
                  action={routes.persons.index.href()}
                  clearHref={clearHref}
                  label="Hledat osobu podle jména nebo příjmení"
                  name="search"
                  parameters={parameters}
                  placeholder="Jméno nebo příjmení"
                  search={view.search}
                />
              </PageSearch>
            )}
            {personCount > 0 && <PageActions>{add}</PageActions>}
          </PageHeader>
          <PageBody>
            {personCount === 0 ? (
              <EmptyNotice>
                <IconUsers size={24} />
                <h2>Zatím tu nejsou žádné osoby</h2>
                <p>Stačí příjmení.</p>
                {add}
              </EmptyNotice>
            ) : (
              <div mix={contentStyle}>
                <p mix={countsStyle}>
                  <span role="status">{writeCounts(persons)}</span>
                  {pageCount > 1 && (
                    <span>
                      Strana {writeNumber(view.page)} z {writeNumber(pageCount)}
                    </span>
                  )}
                </p>
                {foundCount > 0 ? (
                  <PersonsTable persons={persons} />
                ) : (
                  <EmptyNotice>
                    <IconUsers size={24} />
                    <h2>Pro „{search}“ se nikdo nenašel</h2>
                    <p>
                      Hledá se v křestním jméně, příjmení i rodném příjmení.
                      Zkus jiné slovo nebo jen část jména.
                    </p>
                    <ButtonLink
                      data-gives-search-up=""
                      data-rmx-reset-focus="manual"
                      href={clearHref}
                    >
                      Zrušit hledání
                    </ButtonLink>
                  </EmptyNotice>
                )}
              </div>
            )}
          </PageBody>
        </Page>
      </Document>
    )
  }
}

const PERSON_FORMS: [string, string, string] = ["osoba", "osoby", "osob"]

function writeCounts({
  foundCount,
  livingCount,
  personCount,
  view,
}: PersonList): string {
  const everybody = writeCount(personCount, PERSON_FORMS)
  if (view.search !== "") {
    return `Nalezeno ${writeNumber(foundCount)} · celkem ${everybody}`
  }
  const living = writeCount(livingCount, ["žijící", "žijící", "žijících"])
  return `${everybody} · ${living}`
}