import { html } from "remix/html-template"

import {
  DEFAULT_TREE_VIEW,
  hrefToTree,
  LARGEST_RANGE,
} from "../actions/tree/tree-view.ts"
import { routes } from "../routes.ts"

const hrefTo = (treePersonId: string) =>
  routes.tree.index.href({ treePersonId })
const LARGEST_VIEW = { ...DEFAULT_TREE_VIEW, ...LARGEST_RANGE }
const MARKED_VIEW = {
  ...DEFAULT_TREE_VIEW,
  areLinesThick: false,
  isIncompleteMarked: true,
  isParentlessMarked: true,
}

/** The trees worth a look, for the page of controls. */
export const drawTreeLinks = () => html`
  <a href="${routes.tree.open.href()}">The tree shown last</a>,
  <a href="${hrefTo("anna-novakova")}">with eight siblings</a>,
  <a href="${hrefTo("zdenek-hajek")}">with three parents and a half-sibling</a>,
  <a href="${hrefTo("ruzena-hajkova")}">with a present and a former husband</a>,
  <a href="${hrefTo("josef-novotny")}">wider than the window</a>,
  <a href="${hrefTo("maly")}">of somebody without a first name</a>,
  <a href="${hrefTo("b-dvorak")}">with nobody else</a>,
  <a href="${hrefToTree("josef-novotny", MARKED_VIEW)}"
    >with both marks and without the green lines</a
  >,
  <a href="${hrefTo("viktor-vrana")}"
    >with a circle, in the tangled family only</a
  >, and in the archive of 248 persons only
  <a href="${hrefToTree("person-0-0", LARGEST_VIEW)}"
    >with 70 persons in four generations</a
  >
  or
  <a href="${hrefToTree("person-4-0", LARGEST_VIEW)}"
    >with four generations up</a
  >
`