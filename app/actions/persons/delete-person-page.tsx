import { css, type Handle } from "remix/component"

import { type DeletionSummary } from "../../data/person-deletion.server.ts"
import { routes } from "../../routes.ts"
import { FormFailure } from "../../ui/form-failure/component.tsx"
import { PersonName } from "../../ui/person-name/component.tsx"
import { PersonState } from "../../ui/person-state/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { QuestionDialogActions } from "../../ui/question-dialog-actions/component.tsx"
import { QuestionDialogTitle } from "../../ui/question-dialog-title/component.tsx"
import { QuestionDialog } from "../../ui/question-dialog/component.tsx"
import { shortenId } from "../../utils/shorten-id.ts"
import {
  type TallyLine,
  writeDeleted,
  writeKept,
} from "./deletion-sentences.ts"
import { toOriginParams } from "./dialog-origin.ts"
import {
  hrefToPersonOrigin,
  type PersonOrigin,
  PersonOriginPage,
  toPersonOriginParams,
} from "./person-origin.tsx"
import { PersonParents } from "./person-parents.tsx"
import { PersonYears } from "./person-years.tsx"
import { toSearchParams } from "./persons-view.ts"

type Props = {
  /** The question was opened from the form of the person, which it then goes back to. */
  isFromForm: boolean
  /** The page under the question, of the person it asks about. */
  origin: PersonOrigin
  /** Why the database did not delete the person. */
  refusal?: string
  summary: DeletionSummary
}

const personStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "2px",
  padding: "10px var(--space-3) var(--space-3)",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-canvas)",
  // Under the name, past the avatar.
  "& > * + *": { marginLeft: "40px" },
})

const factsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-1) var(--space-3)",
  marginBottom: "var(--space-1)",
  "& > code": { color: "var(--text-muted)", font: "var(--type-signature)" },
})

const tallyStyle = css({
  "& > section + section": {
    marginTop: "10px",
    paddingTop: "10px",
    borderTop: "1px solid var(--border-default)",
  },
  "& h3": {
    marginBottom: "2px",
    color: "var(--text-muted)",
    font: "var(--type-label)",
  },
  "& p, & ul": {
    margin: 0,
    padding: 0,
    color: "var(--text-secondary)",
    listStyle: "none",
    overflowWrap: "anywhere",
  },
  "& > section > p": { marginBottom: "2px" },
  "& li": { fontVariantNumeric: "tabular-nums" },
  "& li + li": { marginTop: "2px" },
  "& b": { color: "var(--text-primary)", fontWeight: 600 },
})

const noteStyle = css({
  margin: 0,
  color: "var(--text-muted)",
  font: "var(--type-hint)",
})

/** The question whether to delete a person, over their page or over the tree around them (12d). */
export function DeletePersonPage(handle: Handle<Props>) {
  return () => {
    const { isFromForm, origin, refusal, summary } = handle.props
    const { kind, profile, view } = origin
    const { life, person, relatives, roles } = profile
    const { first_name, gender, id } = person
    const searchParams = {
      ...toSearchParams(view),
      ...toPersonOriginParams(kind),
    }
    const formOrigin = kind === "tree" ? "tree-form" : "form"
    const deleted = writeDeleted(summary)
    const kept = writeKept(summary)

    return (
      <PersonOriginPage
        dialog={
          <QuestionDialog
            action={routes.persons.delete.href(
              { personId: id },
              {
                searchParams: {
                  ...searchParams,
                  ...(isFromForm && toOriginParams(formOrigin)),
                },
              }
            )}
            closeHref={
              isFromForm
                ? routes.persons.edit.href({ personId: id }, { searchParams })
                : hrefToPersonOrigin(kind, id, view)
            }
            recordId={id}
          >
            <QuestionDialogTitle>Smazat osobu?</QuestionDialogTitle>
            {/* Always here: a screen reader reads only what comes into a region it already knows. */}
            <div role="alert">
              {refusal !== undefined && (
                <FormFailure canRetry errors={[refusal]} />
              )}
            </div>
            <div mix={personStyle}>
              <PersonName
                description={
                  first_name === null
                    ? (roles.get(id) ?? "křestní jméno neuvedeno")
                    : undefined
                }
                isLiving={life.state.kind === "living"}
                person={person}
              />
              <div mix={factsStyle}>
                <PersonYears life={life} />
                <PersonState gender={gender} state={life.state} />
                <code>{shortenId(id)}</code>
              </div>
              <PersonParents parents={relatives.parents} />
            </div>
            <div mix={tallyStyle}>
              {deleted.length > 0 && (
                <section>
                  <h3>Co se smaže spolu s osobou</h3>
                  {summary.relationships.length > 0 && (
                    <p>Ostatní osoby v archivu zůstanou.</p>
                  )}
                  {renderLines(deleted)}
                </section>
              )}
              {kept.length > 0 && (
                <section>
                  <h3>Co zůstane v archivu bez této osoby</h3>
                  {renderLines(kept)}
                </section>
              )}
              {deleted.length + kept.length === 0 && (
                <p>
                  Osoba nemá v archivu žádné zapsané vztahy, události, fotky ani
                  dokumenty.
                </p>
              )}
            </div>
            <p mix={noteStyle}>
              Po smazání se dole na 10 sekund objeví tlačítko Vrátit.
            </p>
            <QuestionDialogActions>
              <SubmitButton variant="failure" waitingLabel="Mazání…">
                Smazat osobu
              </SubmitButton>
            </QuestionDialogActions>
          </QuestionDialog>
        }
        origin={origin}
        title="Smazat osobu"
      />
    )
  }
}

function renderLines(lines: TallyLine[]) {
  return (
    <ul role="list">
      {lines.map(({ count, details }) => (
        <li key={count}>
          <b>{count}</b>
          {details !== undefined && `: ${details}`}
        </li>
      ))}
    </ul>
  )
}