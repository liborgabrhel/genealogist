import { css, type Handle, type RemixNode } from "remix/component"

import { type PersonListView } from "../../data/person-list.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { type Relative, type Sibling } from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import { Breadcrumbs } from "../../ui/breadcrumbs/component.tsx"
import { ButtonLink } from "../../ui/button-link/component.tsx"
import { EmptyNotice } from "../../ui/empty-notice/component.tsx"
import { PageActions } from "../../ui/page-actions/component.tsx"
import { PageBody } from "../../ui/page-body/component.tsx"
import { PageHeader } from "../../ui/page-header/component.tsx"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { Page } from "../../ui/page/component.tsx"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { RecordCard } from "../../ui/record-card/component.tsx"
import { writeCount } from "../../utils/public/count-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { Document } from "../document.tsx"
import { toOriginParams } from "./dialog-origin.ts"
import { MissingParents } from "./missing-parents.tsx"
import { PersonYears } from "./person-years.tsx"
import { hrefToList, hrefToPerson, toSearchParams } from "./persons-view.ts"
import {
  findOtherRelationships,
  groupRelationships,
  type RelationshipGroup,
  writeSharedParents,
} from "./relationship-groups.ts"
import { RelationshipRow } from "./relationship-row.tsx"

type Props = {
  /** A `Dialog` over the page. */
  dialog?: RemixNode
  /** Whose relationships they are. */
  profile: PersonProfile
  /** The name of the dialog, which is the page then. */
  title?: string
  /** The list the way back leads to. */
  view: PersonListView
}

/** Where the link of the number of siblings on the page of the person leads to (13f). */
export const SIBLINGS_FRAGMENT = "siblings"

const headStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  padding: "20px var(--space-6) 22px",
  borderBottom: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-surface)",
  overflowWrap: "anywhere",
  "@media (width < 48rem)": { padding: "var(--space-4)" },
  "& p": { margin: 0, color: "var(--text-secondary)" },
  "& strong": { color: "var(--text-primary)", fontWeight: 600 },
})

/* Not wider than the way from a name to its actions can be read. */
const groupsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "20px",
  width: "100%",
  maxWidth: "800px",
  "@media (width < 48rem)": { gap: "var(--space-4)" },
})

/* No grid, in which the notice would stand in the middle: it starts where the groups would. */
const emptyStyle = css({ width: "100%" })

const listStyle = css({
  containerType: "inline-size",
  margin: 0,
  padding: 0,
  listStyle: "none",
})

const derivedStyle = css({
  "ul + &": {
    paddingTop: "var(--space-4)",
    borderTop: "1px solid var(--border-strong)",
  },
  "& > h3": { font: "var(--type-button)" },
  "& > p": {
    margin: "2px 0 0",
    color: "var(--text-muted)",
    font: "var(--type-hint)",
  },
  "& > ul": { marginTop: "14px" },
})

/** Every relationship of a person with its note, where it can be corrected and deleted (14b). */
export function RelationshipsPage(handle: Handle<Props>) {
  return () => {
    const { dialog, profile, view } = handle.props
    const { life, person, relatives, roles } = profile
    const { first_name, id, last_name } = person
    const name = writePersonName(first_name, last_name)
    const description =
      first_name === null
        ? (roles.get(id) ?? "křestní jméno neuvedeno")
        : undefined
    const groups = groupRelationships(relatives)
    const filled = groups.filter(
      ({ derived, written }) => derived.length + written.length > 0
    )
    const formHref = routes.persons.addRelationship.href(
      { personId: id },
      {
        searchParams: {
          ...toSearchParams(view),
          ...toOriginParams("relationships"),
        },
      }
    )
    const addLink = (
      <ButtonLink
        data-rmx-reset-scroll="manual"
        href={formHref}
        variant="primary"
      >
        <IconPlus />
        Přidat vztah
      </ButtonLink>
    )

    return (
      <Document
        dialog={dialog}
        title={
          handle.props.title ??
          `Vztahy osoby ${writePersonName(first_name, last_name, description)}`
        }
      >
        <Page>
          <PageHeader>
            <Breadcrumbs
              parents={[
                { href: hrefToList(view), label: "Osoby" },
                { href: hrefToPerson(id, view), label: name },
              ]}
            >
              Vztahy
            </Breadcrumbs>
            {filled.length > 0 && <PageActions>{addLink}</PageActions>}
          </PageHeader>
          <div mix={headStyle}>
            <div>
              <PageTitle size="record">Vztahy</PageTitle>
              <p>
                osoby <strong>{name}</strong>
                {description !== undefined && ` (${description})`} ·{" "}
                <PersonYears life={life} />
              </p>
            </div>
            {filled.length > 0 && <p>{countRelationships(groups)}</p>}
          </div>
          <PageBody>
            {filled.length === 0 ? (
              <div mix={emptyStyle}>
                <EmptyNotice>
                  <h2>Zatím tu nejsou žádné vztahy</h2>
                  <p>Začni třeba rodičem nebo partnerem.</p>
                  {addLink}
                </EmptyNotice>
              </div>
            ) : (
              <div mix={groupsStyle}>
                {groups.map((group) =>
                  renderGroup(group, groups, formHref, view)
                )}
              </div>
            )}
          </PageBody>
        </Page>
      </Document>
    )
  }
}

function renderGroup(
  { derived, key, title, written }: RelationshipGroup,
  groups: RelationshipGroup[],
  formHref: string,
  view: PersonListView
) {
  const parents = groups.find((group) => group.key === "parents")!.written
  // The parents are asked for as soon as anything about the family is known.
  const isGap = key === "parents" && written.length < 2
  if (written.length + derived.length === 0 && !isGap) return null

  const renderRow = (relative: Relative | Sibling) => {
    const isSharing =
      "sharedParentIds" in relative && relative.sharedParentIds.length > 0
    return (
      <RelationshipRow
        key={relative.relationshipId ?? relative.id}
        others={
          relative.relationshipId === null
            ? []
            : findOtherRelationships(groups, relative)
        }
        relative={relative}
        sharedParents={
          isSharing
            ? writeSharedParents(relative.sharedParentIds, parents)
            : undefined
        }
        view={view}
      />
    )
  }
  return (
    <RecordCard
      key={key}
      fragment={key === "siblings" ? SIBLINGS_FRAGMENT : undefined}
      title={title}
    >
      {written.length > 0 && (
        <ul mix={listStyle} role="list">
          {written.map(renderRow)}
        </ul>
      )}
      {isGap && (
        <p>
          <MissingParents count={written.length} href={formHref} />
        </p>
      )}
      {derived.length > 0 && (
        <div mix={derivedStyle}>
          <h3>Podle rodičů</h3>
          <p>
            Archiv pozná sourozence podle toho, že mají aspoň jednoho společného
            rodiče. Jejich vztah tu proto nejde upravit ani smazat.
          </p>
          <ul mix={listStyle} role="list">
            {derived.map(renderRow)}
          </ul>
        </div>
      )}
    </RecordCard>
  )
}

/** _5 zapsaných vztahů · 7 sourozenců podle rodičů_, without what there is none of. */
function countRelationships(groups: RelationshipGroup[]): string {
  const count = (key: "derived" | "written") =>
    groups.reduce((sum, group) => sum + group[key].length, 0)
  return [
    count("written") > 0 &&
      writeCount(count("written"), [
        "zapsaný vztah",
        "zapsané vztahy",
        "zapsaných vztahů",
      ]),
    count("derived") > 0 &&
      `${writeCount(count("derived"), ["sourozenec", "sourozenci", "sourozenců"])} podle rodičů`,
  ]
    .filter(Boolean)
    .join(" · ")
}