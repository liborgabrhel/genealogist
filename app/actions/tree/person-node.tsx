import { css, type Handle } from "remix/component"

import { type PersonInFamily } from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import { IconMan } from "../../ui/icon-man/component.tsx"
import { IconQuestion } from "../../ui/icon-question/component.tsx"
import { IconWoman } from "../../ui/icon-woman/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { PersonAvatar } from "../../ui/public/person-avatar/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { type Mark } from "./find-marks.ts"
import { type Neighbors } from "./find-neighbors.ts"
import { NodeMark } from "./node-mark.tsx"
import { nodeFaceStyle, nodeStyle } from "./node-style.ts"
import { writeNodeYears } from "./node-years.ts"
import { hrefToTree, type TreeView } from "./tree-view.ts"

type Props = {
  anchorId: string
  /** The archive has a parent or a child of theirs whom the tree leaves out (11x). */
  continuation?: "child" | "parent"
  /** It gets the focus when the page opens. */
  isFocused?: boolean
  /** The one the tree is around, in the middle of it. */
  isAnchor?: boolean
  /** The relation is not to the anchor. Their line may go far, so the title says it too (11z). */
  isFar?: boolean
  /** The kinship written under the node, for those beside the anchor. */
  kinship?: string
  /** Those that are shown, at the top right corner. */
  marks: Mark[]
  /** Where the arrow keys lead from here (11t). */
  neighbors: Neighbors
  /** The id of the element, for the anchor, their ancestors and descendants. */
  nodeId?: string
  person: PersonInFamily
  /** The key of the place, which the neighbors of others name. */
  place: string
  /** Who the person is, for a screen reader, which sees no lines: _otec osoby Marie Novotná_. */
  relation?: string
  style: { left: string; top: string }
  /** What the tree shows, for the one it leads to. */
  view: TreeView
}

const SEXES = {
  male: { Icon: IconMan, text: "muž" },
  female: { Icon: IconWoman, text: "žena" },
  unstated: { Icon: IconQuestion, text: "pohlaví neuvedeno" },
}

const CONTINUATIONS = {
  child: "v archivu má aspoň jedno dítě",
  parent: "v archivu má aspoň jednoho rodiče",
}

const wordsStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: "1px",
  minWidth: 0,
  "& > *": {
    display: "-webkit-box",
    overflow: "hidden",
    WebkitBoxOrient: "vertical",
  },
  "& > b": {
    font: "var(--type-node)",
    overflowWrap: "anywhere",
    WebkitLineClamp: 2,
  },
  "& > small": {
    color: "var(--text-muted)",
    font: "var(--type-node-years)",
    WebkitLineClamp: 1,
  },
  "[data-is-anchor] &": { "& > small": { color: "var(--accent-text)" } },
  "&&[data-is-incomplete] > small": { color: "var(--warning-strong)" },
  "&[data-is-long]": {
    "& > b": { WebkitLineClamp: 1 },
    // The second line ends beside the sign of the sex.
    "& > small": { WebkitLineClamp: 2, paddingRight: "15px" },
  },
})

const signStyle = css({
  position: "absolute",
  right: "9px",
  bottom: "6px",
  color: "var(--text-muted)",
})

const kinshipStyle = css({
  position: "absolute",
  top: "calc(100% + 5px)",
  insetInline: "-1px",
  color: "var(--text-secondary)",
  font: "var(--type-detail)",
  textAlign: "center",
})

/* No line leads to this corner, and nothing in the node is covered (11aa). */
const marksStyle = css({
  position: "absolute",
  right: "-9px",
  bottom: "calc(100% - 5px)",
  display: "flex",
  gap: "max(3px, 2px / var(--tree-scale))",
})

/**
 * A person in the tree (11b, 11f). It leads to the tree around them, and wherever the anchor stands, to
 * the page of the person, because their tree is already here.
 */
export function PersonNode(handle: Handle<Props>) {
  return () => {
    const {
      anchorId,
      continuation,
      isAnchor,
      isFar,
      isFocused,
      kinship,
      marks,
      neighbors,
      nodeId,
      person,
      place,
      relation,
      style,
      view,
    } = handle.props
    const { first_name, gender, id, last_name, life } = person
    const { isIncomplete, isLong, spoken, text } = writeNodeYears(life)
    const shape = gender ?? "unstated"
    const sex = SEXES[shape]
    const name = writePersonName(first_name, last_name)
    const destination = id === anchorId ? "stránka osoby" : undefined
    const missing = [
      marks.includes("parentless") ? "rodiče neuvedeni" : undefined,
      // The years that are missing are said already.
      marks.includes("incomplete") && first_name === null
        ? "křestní jméno neuvedeno"
        : undefined,
    ]
    return (
      <a
        id={nodeId}
        aria-current={isAnchor ? "true" : undefined}
        autofocus={isFocused}
        data-down={neighbors.down}
        data-is-anchor={isAnchor ? "" : undefined}
        data-left={neighbors.left}
        data-place={place}
        data-right={neighbors.right}
        data-shape={shape}
        data-up={neighbors.up}
        href={
          id === anchorId
            ? routes.persons.show.href({ personId: id })
            : hrefToTree(id, view)
        }
        mix={nodeStyle}
        style={style}
      >
        <span
          aria-hidden="true"
          mix={nodeFaceStyle}
          title={join([
            name,
            isFar ? relation : undefined,
            destination,
            text,
            ...missing,
          ])}
        >
          <PersonAvatar
            firstName={first_name}
            gender={gender}
            isLiving={life.state.kind === "living"}
            lastName={last_name}
          />
          <span
            data-is-incomplete={isIncomplete ? "" : undefined}
            data-is-long={isLong ? "" : undefined}
            mix={wordsStyle}
          >
            <b>{name}</b>
            <small>{text}</small>
          </span>
          <sex.Icon mix={signStyle} size={11} />
          {kinship !== undefined && <span mix={kinshipStyle}>{kinship}</span>}
          {marks.length > 0 && (
            <span mix={marksStyle}>
              {marks.map((mark) => (
                <NodeMark key={mark} mark={mark} />
              ))}
            </span>
          )}
        </span>
        <span mix={hiddenTextStyle}>
          {join([
            name,
            relation,
            destination,
            spoken,
            sex.text,
            ...missing,
            continuation && CONTINUATIONS[continuation],
          ])}
        </span>
      </a>
    )
  }
}

const join = (parts: (string | undefined)[]) =>
  parts.filter((part) => part !== undefined).join(", ")