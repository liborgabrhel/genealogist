import { css, type Handle, type RemixNode } from "remix/component"

import { type PersonListView } from "../../data/person-list.server.ts"
import { type Relative } from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { PersonAvatar } from "../../ui/public/person-avatar/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { nameRelationship } from "../../utils/public/relationship-words.ts"
import { PersonYears } from "./person-years.tsx"
import { hrefToPerson, toSearchParams } from "./persons-view.ts"
import {
  toRelationshipElementId,
  toSiblingElementId,
} from "./relationship-groups.ts"
import { WrittenSiblingTag } from "./written-sibling-tag.tsx"
import { judgeWrittenSibling } from "./written-sibling.ts"

type Props = {
  /** What has to be settled about the relationship, under its note. */
  children?: RemixNode
  /** What else the relative is written down as. */
  others: Relative[]
  /** By which parents somebody is a sibling, a line for each. */
  reasons: string[]
  relative: Relative
  view: PersonListView
}

/* The actions stand beside the text only where the name keeps enough room (14u). */
const rowStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-2) 20px",
  paddingBlock: "14px",
  "& + &": { borderTop: "1px solid var(--bg-subtle)" },
  "&:first-child": { paddingTop: 0 },
  "&:last-child": { paddingBottom: 0 },
  "@container (width >= 440px)": {
    gridTemplateColumns: "minmax(0, 1fr) auto",
  },
})

const textStyle = css({
  display: "flex",
  flexDirection: "column",
  gap: "6px",
  minWidth: 0,
  overflowWrap: "anywhere",
  // Under the name, past the avatar.
  "& > p": {
    maxWidth: "68ch",
    margin: "0 0 0 40px",
    color: "var(--text-secondary)",
    whiteSpace: "pre-line",
    "& > span": { color: "var(--text-muted)" },
  },
  "& > [data-is-doubt]": { marginLeft: "40px" },
  "& > [data-is-advice]": {
    paddingLeft: "10px",
    borderLeft: "2px solid var(--border-strong)",
    color: "var(--text-muted)",
    font: "var(--type-hint)",
  },
})

const personStyle = css({
  display: "flex",
  alignItems: "flex-start",
  gap: "10px",
  minWidth: 0,
  "& > :first-child": { marginTop: "7px" },
  "& > div": { minWidth: 0 },
  "& p": {
    margin: 0,
    color: "var(--text-secondary)",
    font: "var(--type-hint)",
  },
})

const nameStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "baseline",
  gap: "0 var(--space-2)",
  "& > a": {
    position: "relative",
    minWidth: 0,
    color: "var(--text-primary)",
    font: "var(--type-name)",
    textDecorationColor: "var(--border-strong)",
    textUnderlineOffset: "4px",
    "&:hover": {
      color: "var(--accent-hover)",
      textDecorationColor: "currentColor",
    },
    // As high as a finger needs.
    "&::before": { content: '""', position: "absolute", inset: "-10px 0" },
  },
})

const actionsStyle = css({
  display: "flex",
  alignItems: "flex-start",
  gap: "var(--space-6)",
  paddingLeft: "40px",
  "@container (width >= 440px)": { padding: "1px 0 0" },
  "& > a": {
    position: "relative",
    color: "var(--accent-hover)",
    font: "var(--type-label)",
    textDecoration: "none",
    textUnderlineOffset: "3px",
    whiteSpace: "nowrap",
    "&:hover": { textDecoration: "underline" },
    "&[data-is-danger]": { color: "var(--danger)" },
    // As large as a finger needs.
    "&::before": { content: '""', position: "absolute", inset: "-12px" },
  },
})

/**
 * One relationship in the overview (14b): who it is, the whole note and what can be done with it. A
 * sibling who comes from the parents has nothing to change or to delete, and says which they share.
 */
export function RelationshipRow(handle: Handle<Props>) {
  return () => {
    const { children, others, reasons, relative, view } = handle.props
    const { first_name, gender, id, last_name, life, note } = relative
    const { relationshipId, type } = relative
    const verdict = judgeWrittenSibling(relative)
    const name = writePersonName(first_name, last_name)
    const word = nameRelationship(type, gender)
    const searchParams = toSearchParams(view)
    return (
      <li data-rmx-key={relationshipId ?? id} mix={rowStyle}>
        <div mix={textStyle}>
          <div mix={personStyle}>
            <PersonAvatar
              firstName={first_name}
              gender={gender}
              isLiving={life.state.kind === "living"}
              isOutlined
              lastName={last_name}
            />
            <div>
              <div mix={nameStyle}>
                <a
                  id={
                    relationshipId === null
                      ? toSiblingElementId(id)
                      : toRelationshipElementId(relationshipId)
                  }
                  href={hrefToPerson(id, view)}
                >
                  {name}
                </a>
                {verdict !== undefined && (
                  <WrittenSiblingTag verdict={verdict} />
                )}
              </div>
              <p>
                {word} · <PersonYears life={life} />
              </p>
              {reasons.map((reason) => (
                <p key={reason}>{reason}</p>
              ))}
              {others.map((other) => (
                <p key={other.type}>
                  také {nameRelationship(other.type, gender)}
                </p>
              ))}
            </div>
          </div>
          {note !== null && (
            <p>
              <span>Poznámka:</span> {note}
            </p>
          )}
          {children && <div data-is-doubt="">{children}</div>}
          {verdict === "redundant" && (
            <p data-is-advice="">
              Obě osoby mají v archivu společného rodiče.{" "}
              {note === null
                ? "I když vztah smažeš, tahle osoba zůstane mezi sourozenci podle rodičů."
                : "Když vztah smažeš, smaže se i jeho poznámka. Tahle osoba zůstane mezi sourozenci podle rodičů."}
            </p>
          )}
        </div>
        {relationshipId !== null && (
          <div mix={actionsStyle}>
            <a
              data-rmx-reset-scroll="manual"
              href={routes.persons.editRelationship.href(
                { relationshipId },
                { searchParams }
              )}
            >
              Upravit
              <span mix={hiddenTextStyle}>
                {" "}
                vztah: {name}, {word}
              </span>
            </a>
            <a
              data-is-danger=""
              data-rmx-reset-scroll="manual"
              href={routes.persons.askToDeleteRelationship.href(
                { relationshipId },
                { searchParams }
              )}
            >
              Smazat
              <span mix={hiddenTextStyle}>
                {" "}
                vztah: {name}, {word}
              </span>
            </a>
          </div>
        )}
      </li>
    )
  }
}