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
import { TreePage } from "../tree/tree-page.tsx"
import {
  hrefToTree,
  readTreeView,
  toTreeViewParams,
  type TreeView,
} from "../tree/tree-view.ts"
import { isOpenedFrom, toOriginParams } from "./dialog-origin.ts"
import { PersonPage } from "./person-page.tsx"
import { hrefToPerson, readPersonsView } from "./persons-view.ts"

/** What the address of a dialog says about the page of one person it lies over. */
export type PersonOriginAddress = {
  kind: "person" | "tree"
  /** What the tree shows. */
  treeView: TreeView
  /** The list the page of the person leads back to. */
  view: PersonListView
}

/** The page of one person a dialog lies over: their own, or the tree around them. */
export type PersonOrigin = PersonOriginAddress & {
  profile: PersonProfile
} & ({ kind: "person" } | { kind: "tree"; tree: FamilyTree })

/** Reads the page the address of a dialog names; `undefined` when the person is gone. */
export async function readPersonOrigin(
  database: Database,
  personId: string,
  url: URL
): Promise<PersonOrigin | undefined> {
  const profile = await findPersonProfile(database, personId)
  if (profile === null) return undefined
  const { kind, treeView, view } = readPersonOriginAddress(url)
  if (kind === "person") return { kind, profile, treeView, view }
  const tree = await findFamilyTree(database, personId, treeView)
  return tree === null ? undefined : { kind, profile, tree, treeView, view }
}

export function readPersonOriginAddress(url: URL): PersonOriginAddress {
  const isOverTree = isOpenedFrom(url, "tree") || isOpenedFrom(url, "tree-form")
  return {
    kind: isOverTree ? "tree" : "person",
    treeView: readTreeView(url),
    view: readPersonsView(url),
  }
}

/** What the address of a dialog over that page carries. The page of the person is where every other goes. */
export const toPersonOriginParams = ({ kind, treeView }: PersonOriginAddress) =>
  kind === "tree"
    ? { ...toOriginParams("tree"), ...toTreeViewParams(treeView) }
    : {}

/** Where a dialog over that page leads back to, whether it is closed or saved. */
export const hrefToPersonOrigin = (
  { kind, treeView, view }: PersonOriginAddress,
  personId: string
): string =>
  kind === "tree"
    ? hrefToTree(personId, treeView)
    : hrefToPerson(personId, view)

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
        view={origin.treeView}
      />
    ) : (
      <PersonPage dialog={dialog} profile={profile} title={title} view={view} />
    )
  }
}