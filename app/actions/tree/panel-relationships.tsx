import { type Handle } from "remix/component"

import {
  type Relative,
  type Relatives,
} from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import { RecordCard } from "../../ui/record-card/component.tsx"
import { MissingParents } from "../persons/missing-parents.tsx"
import { NewRelationshipLink } from "../persons/new-relationship-link.tsx"
import { DEFAULT_VIEW } from "../persons/persons-view.ts"
import { RelationshipsLink } from "../persons/relationships-link.tsx"
import { RelativeGroup } from "../persons/relative-group.tsx"
import { RelativeGroups } from "../persons/relative-groups.tsx"
import { RelativeRow } from "../persons/relative-row.tsx"

type Props = {
  /** The form of a new relationship to the person. */
  formHref: string
  personId: string
  personName: string
  relatives: Relatives
}

/**
 * Everybody the archive has around the anchor, each by name and each leading to their own tree (11n). The
 * tree draws only some of the siblings and no step-relatives, so this is the way to the others.
 */
export function PanelRelationships(handle: Handle<Props>) {
  return () => {
    const { formHref, personId, personName, relatives } = handle.props
    const { parents } = relatives
    const everybody: Relative[] = Object.values(relatives).flat()
    const groups = [
      { title: "Partneři", people: relatives.partners },
      { title: "Děti", people: relatives.children },
      { title: "Sourozenci", people: relatives.siblings },
      { title: "Nevlastní rodiče", people: relatives.stepParents },
      { title: "Nevlastní děti", people: relatives.stepChildren },
      { title: "Nevlastní sourozenci", people: relatives.stepSiblings },
    ]

    return (
      <RecordCard
        action={<NewRelationshipLink href={formHref} />}
        foot={
          everybody.some(({ relationshipId }) => relationshipId !== null) && (
            <RelationshipsLink
              personId={personId}
              personName={personName}
              view={DEFAULT_VIEW}
            />
          )
        }
        level={3}
        title="Vztahy"
      >
        {everybody.length === 0 ? (
          <p>Zatím tu nejsou žádné vztahy.</p>
        ) : (
          <RelativeGroups>
            <RelativeGroup
              addition={
                parents.length < 2 && (
                  <MissingParents count={parents.length} href={formHref} />
                )
              }
              level={4}
              title="Rodiče"
            >
              {parents.map(renderRelative)}
            </RelativeGroup>
            {groups.map(({ people, title }) => (
              <RelativeGroup key={title} level={4} title={title}>
                {people.map(renderRelative)}
              </RelativeGroup>
            ))}
          </RelativeGroups>
        )}
      </RecordCard>
    )
  }
}

const renderRelative = (relative: Relative) => (
  <RelativeRow
    key={relative.id}
    destination="rodokmen"
    href={routes.tree.index.href({ treePersonId: relative.id })}
    relative={relative}
  />
)