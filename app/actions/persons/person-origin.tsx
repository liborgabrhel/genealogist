import { type Handle, type RemixNode } from "remix/component"
import { type Database } from "remix/data-table"

import {
  type FamilyTree,
  findFamilyTree,
} from "../../data/family-tree.server.ts"
import { type PersonListView } from "../../data/person-list.server.ts"
import {
  findPersonProfile,
  type PersonProfile,
} from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { TreePage } from "../tree/tree-page.tsx"
import { isOpenedFrom, toOriginParams } from "./dialog-origin.ts"
import { PersonPage } from "./person-page.tsx"
import { hrefToPerson, readPersonsView } from "./persons-view.ts"

/** The page of one person a dialog lies over: their own, or the tree around them. */
export type PersonOrigin = {
  profile: PersonProfile
  /** The list the page of the person leads back to. */
  view: PersonListView
} & ({ kind: "person" } | { kind: "tree"; tree: FamilyTree })

/** Reads the page the address of a dialog names; `undefined` when the person is gone. */
export async function readPersonOrigin(
  database: Database,
  personId: string,
  url: URL
): Promise<PersonOrigin | undefined> {
  const profile = await findPersonProfile(database, personId)
  if (profile === null) return undefined
  const view = readPersonsView(url)
  if (readPersonOriginKind(url) === "person") {
    return { kind: "person", profile, view }
  }
  const tree = await findFamilyTree(database, personId)
  return tree === null ? undefined : { kind: "tree", profile, tree, view }
}

export function readPersonOriginKind(url: URL): PersonOrigin["kind"] {
  return isOpenedFrom(url, "tree") || isOpenedFrom(url, "tree-form")
    ? "tree"
    : "person"
}

/** What the address of a dialog over that page carries. The page of the person is where every other goes. */
export const toPersonOriginParams = (kind: PersonOrigin["kind"]) =>
  kind === "tree" ? toOriginParams("tree") : {}

/** Where a dialog over that page leads back to, whether it is closed or saved. */
export function hrefToPersonOrigin(
  kind: PersonOrigin["kind"],
  personId: string,
  view: PersonListView
): string {
  return kind === "tree"
    ? routes.tree.index.href({ treePersonId: personId })
    : hrefToPerson(personId, view)
}

type Props = {
  /** A `Dialog` over the page. */
  dialog: RemixNode
  origin: PersonOrigin
  /** The name of the dialog, which is the page then. */
  title: string
}

/** The page a dialog about a person was opened from, with the dialog over it. */
export function PersonOriginPage(handle: Handle<Props>) {
  return () => {
    const { dialog, origin, title } = handle.props
    const { profile, view } = origin
    return origin.kind === "tree" ? (
      <TreePage
        dialog={dialog}
        profile={profile}
        title={title}
        tree={origin.tree}
      />
    ) : (
      <PersonPage dialog={dialog} profile={profile} title={title} view={view} />
    )
  }
}
