import { css, type Handle } from "remix/component"

import { type LostSiblings } from "../../data/lost-siblings.server.ts"
import { type PersonListView } from "../../data/person-list.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { type Relative } from "../../data/relationships.server.ts"
import { routes } from "../../routes.ts"
import { FormFailure } from "../../ui/form-failure/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { QuestionDialogActions } from "../../ui/question-dialog-actions/component.tsx"
import { QuestionDialogTitle } from "../../ui/question-dialog-title/component.tsx"
import { QuestionDialog } from "../../ui/question-dialog/component.tsx"
import { writeLifeYears } from "../../utils/public/life-years.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { INVERSE_TYPES } from "../../utils/public/relationship-types.ts"
import { hrefToRelationships, toSearchParams } from "./persons-view.ts"
import {
  RelationshipSide,
  SIDE_LIST,
  sidesStyle,
} from "./public/relationship-side.tsx"
import {
  writeKeptRelationships,
  writeLostSiblings,
} from "./relationship-deletion-sentences.ts"
import {
  findNextElementId,
  findOtherRelationships,
  groupRelationships,
} from "./relationship-groups.ts"
import { RelationshipsPage } from "./relationships-page.tsx"

type Props = {
  /** When the relationship was last changed, which tells it from what it may become meanwhile. */
  askedVersion: string
  /** Who is a sibling only through the relationship. */
  lostSiblings: LostSiblings | null
  /** Whose overview lies under the question. */
  profile: PersonProfile
  /** Why the database did not delete the relationship. */
  refusal?: string
  relationshipId: string
  /** The list on the way to which the overview is. */
  view: PersonListView
}

/** The name under which the question sends what the relationship was when it asked. */
export const ASKED_VERSION = "version"

const listStyle = css(SIDE_LIST)

const sentenceStyle = css({ margin: 0, overflowWrap: "anywhere" })

const changesStyle = css({
  "& > h3": {
    marginBottom: "2px",
    color: "var(--text-muted)",
    font: "var(--type-label)",
  },
  "& > p": {
    margin: 0,
    color: "var(--text-secondary)",
    overflowWrap: "anywhere",
  },
  "& > p + p": { marginTop: "var(--space-2)" },
  // The whole note stands on the page under the question.
  "& > [data-is-note]": {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: 3,
    overflow: "hidden",
    whiteSpace: "pre-line",
  },
})

const noteStyle = css({
  margin: 0,
  color: "var(--text-muted)",
  font: "var(--type-hint)",
})

/** The overview of relationships with the question whether to delete one of them over it (14x). */
export function DeleteRelationshipPage(handle: Handle<Props>) {
  return () => {
    const { askedVersion, lostSiblings, profile, refusal } = handle.props
    const { relationshipId, view } = handle.props
    const { life, person, relatives } = profile
    const relative = Object.values(relatives)
      .flat()
      .find((each) => each.relationshipId === relationshipId)!
    const { note, type } = relative
    const others = findOtherRelationships(
      groupRelationships(relatives),
      relative
    )
    const name = writePersonName(person.first_name, person.last_name)
    const relativeName = writePersonName(
      relative.first_name,
      relative.last_name
    )

    return (
      <RelationshipsPage
        dialog={
          <QuestionDialog
            action={routes.persons.deleteRelationship.href(
              { relationshipId },
              { searchParams: toSearchParams(view) }
            )}
            closeHref={hrefToRelationships(person.id, view)}
            nextFocusId={findNextElementId(relatives, relationshipId)}
            recordId={relationshipId}
          >
            <QuestionDialogTitle>Smazat vztah?</QuestionDialogTitle>
            {/* Always here: a screen reader reads only what comes into a region it already knows. */}
            <div role="alert">
              {refusal !== undefined && (
                <FormFailure canRetry errors={[refusal]} />
              )}
            </div>
            <input type="hidden" name={ASKED_VERSION} value={askedVersion} />
            <div mix={sidesStyle}>
              <span>Zapsaný vztah</span>
              {/* Safari takes a list without marks for no list. */}
              <ul mix={listStyle} role="list">
                <li>
                  <RelationshipSide
                    otherName={name}
                    person={toSide(relative, relative.life)}
                    type={type}
                  />
                </li>
                <li>
                  <RelationshipSide
                    otherName={relativeName}
                    person={toSide(person, life)}
                    type={INVERSE_TYPES[type]}
                  />
                </li>
              </ul>
            </div>
            <p mix={sentenceStyle}>
              {[
                "Obě osoby v archivu zůstanou.",
                isRedundant(relative) &&
                  "Archiv je dál ukáže jako sourozence, protože mají společného rodiče.",
                others.length > 0 && writeKeptRelationships(others, name),
              ]
                .filter(Boolean)
                .join(" ")}
            </p>
            {(note !== null || lostSiblings !== null) && (
              <section mix={changesStyle}>
                <h3>Co se ještě změní</h3>
                {note !== null && (
                  <p data-is-note="">Smaže se i poznámka: {note}</p>
                )}
                {lostSiblings !== null && (
                  <p>
                    {writeLostSiblings(
                      lostSiblings,
                      lostSiblings.childId === person.id ? name : relativeName
                    )}
                  </p>
                )}
              </section>
            )}
            <p mix={noteStyle}>
              Po smazání se dole na 10 sekund objeví tlačítko Vrátit.
            </p>
            <QuestionDialogActions>
              <SubmitButton variant="failure" waitingLabel="Mazání…">
                Smazat vztah
              </SubmitButton>
            </QuestionDialogActions>
          </QuestionDialog>
        }
        profile={profile}
        title="Smazat vztah"
        view={view}
      />
    )
  }
}

/** A sibling who shares a parent stays one without anybody writing it down. */
const isRedundant = (relative: Relative) =>
  "sharedParentIds" in relative &&
  (relative.sharedParentIds as string[]).length > 0

const toSide = (
  {
    first_name,
    gender,
    last_name,
  }: Pick<Relative, "first_name" | "gender" | "last_name">,
  life: Relative["life"]
) => ({
  firstName: first_name,
  gender,
  lastName: last_name,
  years: writeLifeYears(life),
})