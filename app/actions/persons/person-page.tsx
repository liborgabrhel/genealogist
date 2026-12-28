import { css, type Handle, type RemixNode } from "remix/component"

import { type PersonListView } from "../../data/person-list.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { Breadcrumbs } from "../../ui/breadcrumbs/component.tsx"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { IconTree } from "../../ui/icon-tree/component.tsx"
import { PageActions } from "../../ui/page-actions/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { RecordCard } from "../../ui/record-card/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { shortenId } from "../../utils/shorten-id.ts"
import { Document } from "../document.tsx"
import { PersonFacts } from "./person-facts.tsx"
import { PersonHead } from "./person-head.tsx"
import { PersonRelationships } from "./person-relationships.tsx"
import { PersonTimeline } from "./person-timeline.tsx"
import { hrefToList, toSearchParams } from "./persons-view.ts"

type Props = {
  /** A `Dialog` over the page. */
  dialog?: RemixNode
  profile: PersonProfile
  /** The name of the dialog, which is the page then. */
  title?: string
  /** The list the way back leads to. */
  view: PersonListView
}

const recordStyle = css({
  containerType: "inline-size",
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "20px",
  width: "100%",
})

/* In the order they are read on a phone; the column on the right is only drawn beside the rest (13h). */
const partsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "20px",
  "& > div": {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gap: "20px",
  },
  "@container (width >= 880px)": {
    gridTemplateColumns: "minmax(0, 1fr) 384px",
    gridTemplateRows: "auto 1fr",
    alignItems: "start",
    gap: "20px var(--space-6)",
    "& > div": { gridColumn: 2, gridRow: "1 / span 2" },
  },
})

const noteStyle = css({
  "&&": {
    maxWidth: "72ch",
    color: "var(--text-primary)",
    font: "var(--type-note)",
    whiteSpace: "pre-line",
  },
})

const footStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "var(--space-2) var(--space-4)",
  "& > code": { color: "var(--text-muted)", font: "var(--type-signature)" },
})

/** Everything the archive says about a person (13c). */
export function PersonPage(handle: Handle<Props>) {
  return () => {
    const { dialog, profile, view } = handle.props
    const { events, life, person, relatives } = profile
    const { first_name, id, last_name, note } = person
    const name = writePersonName(first_name, last_name)
    const address = [
      { personId: id },
      { searchParams: toSearchParams(view) },
    ] as const
    const formHref = routes.persons.edit.href(...address)
    return (
      <Document dialog={dialog} title={handle.props.title ?? name}>
        <Page>
          <PageHeader>
            <Breadcrumbs parents={[{ href: hrefToList(view), label: "Osoby" }]}>
              {name}
            </Breadcrumbs>
            <PageActions>
              <ButtonLink href={routes.tree.index.href({ treePersonId: id })}>
                <IconTree />
                <span>
                  Rodokmen<span mix={hiddenTextStyle}> osoby {name}</span>
                </span>
              </ButtonLink>
              <ButtonLink
                data-rmx-reset-scroll="manual"
                href={formHref}
                variant="primary"
              >
                Upravit osobu
              </ButtonLink>
            </PageActions>
          </PageHeader>
          <PersonHead formHref={formHref} profile={profile} />
          <PageBody>
            <div mix={recordStyle}>
              <div mix={partsStyle}>
                <PersonTimeline
                  events={events}
                  formHref={routes.persons.addEvent.href(...address)}
                  life={life}
                  personId={id}
                  personName={name}
                  view={view}
                />
                <div>
                  <PersonRelationships
                    formHref={routes.persons.addRelationship.href(...address)}
                    personId={id}
                    personName={name}
                    relatives={relatives}
                    view={view}
                  />
                  <PersonFacts formHref={formHref} profile={profile} />
                </div>
                {note !== null && (
                  <RecordCard title="Poznámka">
                    <p mix={noteStyle}>{note}</p>
                  </RecordCard>
                )}
              </div>
              <div data-record-foot="" mix={footStyle}>
                <code>{shortenId(id)}</code>
                <ButtonLink
                  data-rmx-reset-scroll="manual"
                  href={routes.persons.askToDelete.href(...address)}
                  variant="danger"
                >
                  Smazat osobu
                </ButtonLink>
              </div>
            </div>
          </PageBody>
        </Page>
      </Document>
    )
  }
}