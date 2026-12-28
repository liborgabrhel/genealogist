import { css, type Handle } from "remix/component"

import { type PersonListView } from "../../data/person-list.server.ts"
import {
  type Relative,
  type Relatives,
  type Sibling,
} from "../../data/relationships.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { RecordCard } from "../../ui/record-card/component.tsx"
import { MissingParents } from "./missing-parents.tsx"
import { NewRecordLink } from "./new-record-link.tsx"
import { hrefToPerson, hrefToRelationships } from "./persons-view.ts"
import { RelationshipsLink } from "./relationships-link.tsx"
import { FRAGMENTS } from "./relationships-page.tsx"
import { RelativeGroup } from "./relative-group.tsx"
import { RelativeGroups } from "./relative-groups.tsx"
import { RelativeRow } from "./relative-row.tsx"
import { countSiblings } from "./sibling-counts.ts"

type Props = {
  /** The form of a new relationship to the person. */
  formHref: string
  personId: string
  personName: string
  relatives: Relatives
  view: PersonListView
}

const countStyle = css({
  position: "relative",
  textUnderlineOffset: "3px",
  // Bigger for a finger, but not over the row of a sibling above it.
  "&::before": {
    content: '""',
    position: "absolute",
    inset: "0 calc(-1 * var(--space-2)) -12px",
  },
})

/**
 * The relatives of a person (13f). The siblings who come from the parents are numbers, which lead to their
 * names. Here it is only read: the relationships are corrected in the overview.
 */
export function PersonRelationships(handle: Handle<Props>) {
  return () => {
    const { formHref, personId, personName, relatives, view } = handle.props
    const { children, parents, partners, siblings } = relatives
    const { stepChildren, stepParents, stepSiblings } = relatives
    const everybody: Relative[] = Object.values(relatives).flat()
    const isEmpty = everybody.length === 0
    const hasWritten = everybody.some(
      ({ relationshipId }) => relationshipId !== null
    )
    const derived = siblings.filter(
      ({ sharedParentIds }) => sharedParentIds.length > 0
    )
    const written = siblings.filter((sibling) => !derived.includes(sibling))

    const renderRow = (relative: Relative) => (
      <RelativeRow
        key={relative.id}
        href={hrefToPerson(relative.id, view)}
        relative={relative}
      />
    )

    /** The number of siblings, which leads to their names and to why they are siblings. */
    const renderCount = (
      group: keyof typeof FRAGMENTS,
      people: Sibling[],
      reason: string
    ) => (
      <a
        href={`${hrefToRelationships(personId, view)}#${FRAGMENTS[group]}`}
        mix={countStyle}
      >
        {countSiblings(people)}
        <span mix={hiddenTextStyle}>
          , {people.length === 1 ? "jméno" : "jména"} a {reason}
        </span>
      </a>
    )

    return (
      <RecordCard
        action={<NewRecordLink href={formHref}>Přidat vztah</NewRecordLink>}
        foot={
          hasWritten && (
            <RelationshipsLink
              personId={personId}
              personName={personName}
              view={view}
            />
          )
        }
        title="Vztahy"
      >
        {isEmpty ? (
          <p>Zatím tu nejsou žádné vztahy.</p>
        ) : (
          <RelativeGroups>
            <RelativeGroup
              addition={
                parents.length < 2 && (
                  <MissingParents count={parents.length} href={formHref} />
                )
              }
              title="Rodiče"
            >
              {parents.map(renderRow)}
            </RelativeGroup>
            <RelativeGroup title="Partneři">
              {partners.map(renderRow)}
            </RelativeGroup>
            <RelativeGroup title="Děti">
              {children.map(renderRow)}
            </RelativeGroup>
            <RelativeGroup
              addition={
                derived.length > 0 && (
                  <>
                    Podle rodičů:{" "}
                    {renderCount(
                      "siblings",
                      derived,
                      derived.length === 1 &&
                        derived[0]!.type === "half-sibling"
                        ? "společný rodič"
                        : "společní rodiče"
                    )}
                  </>
                )
              }
              title="Sourozenci"
            >
              {written.map(renderRow)}
            </RelativeGroup>
            <RelativeGroup title="Nevlastní rodiče">
              {stepParents.map(renderRow)}
            </RelativeGroup>
            <RelativeGroup title="Nevlastní děti">
              {stepChildren.map(renderRow)}
            </RelativeGroup>
            <RelativeGroup
              addition={
                stepSiblings.length > 0 &&
                renderCount(
                  "stepSiblings",
                  stepSiblings,
                  "kdo je komu nevlastním rodičem"
                )
              }
              title="Nevlastní sourozenci"
            />
          </RelativeGroups>
        )}
      </RecordCard>
    )
  }
}