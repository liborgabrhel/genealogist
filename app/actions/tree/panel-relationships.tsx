import { type Handle } from "remix/component"

import {
  type Relative,
  type Relatives,
} from "../../data/relationships.server.ts"
import { RecordCard } from "../../ui/record-card/component.tsx"
import { MissingParents } from "../persons/missing-parents.tsx"
import { NewRecordLink } from "../persons/new-record-link.tsx"
import { DEFAULT_VIEW } from "../persons/persons-view.ts"
import { RelationshipsLink } from "../persons/relationships-link.tsx"
import { RelativeGroup } from "../persons/relative-group.tsx"
import { RelativeGroups } from "../persons/relative-groups.tsx"
import { RelativeRow } from "../persons/relative-row.tsx"
import { hrefToTree, type TreeView } from "./tree-view.ts"

type Props = {
  /** The form of a new relationship to the person. */
  formHref: string
  personId: string
  personName: string
  relatives: Relatives
  /** What the tree shows, for the tree each of them leads to. */
  view: TreeView
}

/**
 * Everybody the archive has around the anchor, each by name and each leading to their own tree (11n). The
 * tree draws only some of the siblings and no step-relatives, so this is the way to the others.
 */
export function PanelRelationships(handle: Handle<Props>) {
  return () => {
    const { formHref, personId, personName, relatives, view } = handle.props
    const { parents } = relatives
    const renderRelative = (relative: Relative) => (
      <RelativeRow
        key={relative.id}
        destination="rodokmen"
        href={hrefToTree(relative.id, view)}
        relative={relative}
      />
    )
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
        action={<NewRecordLink href={formHref}>Přidat vztah</NewRecordLink>}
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