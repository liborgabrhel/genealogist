import { type Handle } from "remix/component"

import { type PersonListView } from "../../data/person-list.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { hrefToRelationships } from "./persons-view.ts"

type Props = {
  personId: string
  personName: string
  view: PersonListView
}

/** Leads to where the relationships of a person are corrected and deleted (13f, 14d, 14l). */
export function RelationshipsLink(handle: Handle<Props>) {
  return () => {
    const { personId, personName, view } = handle.props
    return (
      <a href={hrefToRelationships(personId, view)}>
        Upravit vztahy<span mix={hiddenTextStyle}> osoby {personName}</span>
      </a>
    )
  }
}