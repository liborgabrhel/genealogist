import { css, type Handle, type RemixNode } from "remix/component"

import { type PersonListView } from "../../data/person-list.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import {
  type Relative,
  type Relatives,
  type Sibling,
} from "../../data/relationships.server.ts"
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
import { LinkRow } from "./link-row.tsx"
import { MissingParents } from "./missing-parents.tsx"
import { PersonYears } from "./person-years.tsx"
import {
  hrefToList,
  hrefToPerson,
  hrefToRelationships,
  toSearchParams,
} from "./persons-view.ts"
import {
  findOtherRelationships,
  findSiblingParents,
  groupRelationships,
  type RelationshipGroup,
  writeSiblingReasons,
} from "./relationship-groups.ts"
import { RelationshipRow } from "./relationship-row.tsx"
import { countSiblings } from "./sibling-counts.ts"
import { SiblingDoubt } from "./sibling-doubt.tsx"
import { judgeWrittenSibling } from "./written-sibling.ts"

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

/** Where the links of the numbers of siblings on the page of the person lead to (13f). */
export const FRAGMENTS = {
  siblings: "siblings",
  stepSiblings: "step-siblings",
}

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
    maxWidth: "68ch",
    margin: 0,
    color: "var(--text-muted)",
    font: "var(--type-hint)",
  },
  "& > h3 + p": { marginTop: "2px" },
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
                  renderGroup(group, {
                    formHref,
                    groups,
                    personName: name,
                    relatives,
                    view,
                  })
                )}
              </div>
            )}
          </PageBody>
        </Page>
      </Document>
    )
  }
}

type Overview = {
  /** The form of a new relationship to the person. */
  formHref: string
  groups: RelationshipGroup[]
  personName: string
  relatives: Relatives
  view: PersonListView
}

function renderGroup(
  { derived, key, title, written }: RelationshipGroup,
  { formHref, groups, personName, relatives, view }: Overview
) {
  // The parents are asked for as soon as anything about the family is known.
  const isGap = key === "parents" && written.length < 2
  if (written.length + derived.length === 0 && !isGap) return null

  const renderRow = (relative: Relative | Sibling) => (
    <RelationshipRow
      key={relative.relationshipId ?? relative.id}
      others={
        relative.relationshipId === null
          ? []
          : findOtherRelationships(groups, relative)
      }
      reasons={
        "sharedParentIds" in relative
          ? writeSiblingReasons(relative, relatives, personName)
          : []
      }
      relative={relative}
      view={view}
    >
      {judgeWrittenSibling(relative) === "doubtful" && (
        <SiblingDoubt
          formHref={formHref}
          personName={personName}
          relative={relative}
          view={view}
        />
      )}
    </RelationshipRow>
  )
  return (
    <RecordCard
      key={key}
      foot={
        derived.length > 0 && (
          <LinkRow>
            {findSiblingParents(derived, relatives).map(
              ({ first_name, id, last_name }) => (
                <a key={id} href={hrefToRelationships(id, view)}>
                  Upravit vztahy osoby {writePersonName(first_name, last_name)}
                </a>
              )
            )}
          </LinkRow>
        )
      }
      fragment={
        key === "siblings" || key === "stepSiblings"
          ? FRAGMENTS[key]
          : undefined
      }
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
          {key === "stepSiblings" ? (
            <p>
              V archivu nemají společného rodiče. Rodič jedné osoby je
              nevlastním rodičem druhé. Jejich sourozenecký vztah tu nejde
              upravit ani smazat. Vztahy rodičů můžeš opravit přes odkazy pod
              seznamem.
            </p>
          ) : (
            <>
              <h3>Podle rodičů</h3>
              <p>
                Tihle sourozenci mají v archivu aspoň jednoho společného rodiče.
                Jejich vztah tu nejde upravit ani smazat. Pokud sem někdo
                nepatří, otevři odkaz pod seznamem a oprav vztah u společného
                rodiče.
              </p>
            </>
          )}
          <ul mix={listStyle} role="list">
            {derived.map(renderRow)}
          </ul>
        </div>
      )}
    </RecordCard>
  )
}

/** _5 zapsaných vztahů · Podle rodičů: 7 sourozenců_, without what there is none of. */
function countRelationships(groups: RelationshipGroup[]): string {
  const written = groups.flatMap((group) => group.written).length
  const derived = groups.flatMap((group) => group.derived)
  return [
    written > 0 &&
      writeCount(written, [
        "zapsaný vztah",
        "zapsané vztahy",
        "zapsaných vztahů",
      ]),
    derived.length > 0 && `Podle rodičů: ${countSiblings(derived)}`,
  ]
    .filter(Boolean)
    .join(" · ")
}