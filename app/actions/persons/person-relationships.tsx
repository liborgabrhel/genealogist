import { css, type Handle, type RemixNode } from "remix/component"

import { type PersonListView } from "../../data/person-list.server.ts"
import {
  type Relative,
  type Relatives,
} from "../../data/relationships.server.ts"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { IconPlus } from "../../ui/public/icon-plus/component.tsx"
import { PersonAvatar } from "../../ui/public/person-avatar/component.tsx"
import { RecordCard } from "../../ui/record-card/component.tsx"
import { writeCount } from "../../utils/public/count-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { nameRelationship } from "../../utils/public/relationship-words.ts"
import { MissingParents } from "./missing-parents.tsx"
import { PersonYears } from "./person-years.tsx"
import { hrefToPerson, hrefToRelationships } from "./persons-view.ts"
import { RelationshipsLink } from "./relationships-link.tsx"
import { SIBLINGS_FRAGMENT } from "./relationships-page.tsx"

type Props = {
  /** The form of a new relationship to the person. */
  formHref: string
  personId: string
  personName: string
  relatives: Relatives
  view: PersonListView
}

const addStyle = css({
  position: "relative",
  display: "inline-flex",
  alignItems: "center",
  gap: "5px",
  color: "var(--accent-hover)",
  font: "var(--type-label)",
  textDecoration: "none",
  textUnderlineOffset: "3px",
  whiteSpace: "nowrap",
  "&:hover": { color: "var(--accent-pressed)", textDecoration: "underline" },
  // As high as a finger needs.
  "&::before": {
    content: '""',
    position: "absolute",
    inset: "-12px calc(-1 * var(--space-2))",
  },
})

const groupsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  // The link over each row would show through a dialog and a message.
  isolation: "isolate",
  "& h3": { color: "var(--text-muted)", font: "var(--type-label)" },
  "& ul": {
    margin: "0 calc(-1 * var(--space-2))",
    padding: 0,
    listStyle: "none",
  },
  "& p": {
    margin: 0,
    color: "var(--text-secondary)",
    font: "var(--type-hint)",
  },
})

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

const relativeStyle = css({
  position: "relative",
  display: "flex",
  alignItems: "flex-start",
  gap: "10px",
  padding: "3px var(--space-2)",
  borderRadius: "var(--radius-row)",
  "&:has(a:hover)": { backgroundColor: "var(--bg-inset)" },
  "&:has(a:focus-visible)": {
    outline: "3px solid var(--focus-ring)",
    outlineOffset: "-3px",
  },
  "& > :first-child": { marginTop: "7px" },
  "& > div": { minWidth: 0, overflowWrap: "anywhere" },
  "& a": {
    color: "var(--text-primary)",
    font: "var(--type-name)",
    textDecoration: "none",
    textUnderlineOffset: "3px",
    "&:hover": { textDecoration: "underline" },
    "&:focus-visible": { outline: "none" },
    "&::after": { content: '""', position: "absolute", inset: 0 },
  },
})

/**
 * The relatives of a person (13f). The siblings who share a parent are a number, which leads to their
 * names. Here it is only read: the relationships are corrected in the overview.
 */
export function PersonRelationships(handle: Handle<Props>) {
  return () => {
    const { formHref, personId, personName, relatives, view } = handle.props
    const { children, parents, partners, siblings } = relatives
    const { stepChildren, stepParents } = relatives
    const everybody: Relative[] = Object.values(relatives).flat()
    const isEmpty = everybody.length === 0
    const hasWritten = everybody.some(
      ({ relationshipId }) => relationshipId !== null
    )
    const derived = siblings.filter(
      ({ sharedParentIds }) => sharedParentIds.length > 0
    )
    const written = siblings.filter((sibling) => !derived.includes(sibling))

    const renderGroup = (
      title: string,
      people: Relative[],
      addition?: RemixNode
    ) =>
      (people.length > 0 || addition) && (
        <section>
          <h3>{title}</h3>
          {people.length > 0 && (
            <ul role="list">
              {people.map((relative) => renderRelative(relative, view))}
            </ul>
          )}
          {addition && <p>{addition}</p>}
        </section>
      )

    return (
      <RecordCard
        action={
          <a data-rmx-reset-scroll="manual" href={formHref} mix={addStyle}>
            <IconPlus />
            Přidat vztah
          </a>
        }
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
          <div mix={groupsStyle}>
            {renderGroup(
              "Rodiče",
              parents,
              parents.length < 2 && (
                <MissingParents count={parents.length} href={formHref} />
              )
            )}
            {renderGroup("Partneři", partners)}
            {renderGroup("Děti", children)}
            {renderGroup(
              "Sourozenci",
              written,
              derived.length > 0 && (
                <>
                  Podle rodičů:{" "}
                  <a
                    href={`${hrefToRelationships(personId, view)}#${SIBLINGS_FRAGMENT}`}
                    mix={countStyle}
                  >
                    {writeCount(derived.length, [
                      "sourozenec",
                      "sourozenci",
                      "sourozenců",
                    ])}
                    <span mix={hiddenTextStyle}>
                      , {derived.length === 1 ? "jméno" : "jména"} a společní
                      rodiče
                    </span>
                  </a>
                </>
              )
            )}
            {renderGroup("Nevlastní rodiče", stepParents)}
            {renderGroup("Nevlastní děti", stepChildren)}
          </div>
        )}
      </RecordCard>
    )
  }
}

function renderRelative(relative: Relative, view: PersonListView) {
  const { first_name, gender, id, last_name, life, type } = relative
  return (
    <li data-pressable="" data-rmx-key={id} key={id} mix={relativeStyle}>
      <PersonAvatar
        firstName={first_name}
        gender={gender}
        isLiving={life.state.kind === "living"}
        isOutlined
        lastName={last_name}
      />
      <div>
        <a href={hrefToPerson(id, view)}>
          {writePersonName(first_name, last_name)}
        </a>
        <p>
          {nameRelationship(type, gender)} · <PersonYears life={life} />
        </p>
      </div>
    </li>
  )
}