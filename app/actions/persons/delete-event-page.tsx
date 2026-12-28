import { css, type Handle } from "remix/component"

import { type EventRecord } from "../../data/event-record.server.ts"
import { type PersonListView } from "../../data/person-list.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { routes } from "../../routes.ts"
import { FormFailure } from "../../ui/form-failure/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { QuestionDialogActions } from "../../ui/question-dialog-actions/component.tsx"
import { QuestionDialogTitle } from "../../ui/question-dialog-title/component.tsx"
import { QuestionDialog } from "../../ui/question-dialog/component.tsx"
import { describeDate } from "../../utils/describe-date.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writeChanges, writeLinked } from "./event-deletion-sentences.ts"
import { writeEventTitle } from "./event-title.ts"
import { ASKED_VERSION, writeEventVersion } from "./event-version.ts"
import { PersonPage } from "./person-page.tsx"
import { findNextEventLinkId } from "./person-timeline.tsx"
import { hrefToEvent, toSearchParams } from "./persons-view.ts"
import { sidesStyle } from "./public/relationship-side.tsx"
import { noteStyle, tallyStyle } from "./question-styles.ts"

type Props = {
  event: EventRecord
  /** The event is not the one that was asked about before. */
  isChanged: boolean
  /** Everybody in the archive. */
  persons: PersonChoice[]
  /** Whose page lies under the question. */
  profile: PersonProfile
  /** Why the database did not delete the event. */
  refusal?: string
  /** The list on the way to which the page is. */
  view: PersonListView
}

const eventStyle = css({
  "& > p": { margin: 0, overflowWrap: "anywhere" },
  "& > p:first-of-type": { font: "var(--type-name)" },
})

const sentenceStyle = css({
  margin: 0,
  color: "var(--text-secondary)",
  "& > strong": { color: "var(--text-primary)", fontWeight: 600 },
})

/** The question whether to delete an event, over the page of the person it was opened from (15m). */
export function DeleteEventPage(handle: Handle<Props>) {
  return () => {
    const { event, isChanged, persons, profile } = handle.props
    const { refusal, view } = handle.props
    const { id, name, ownerIds, place, relatedIds, type, unplacedIds } = event
    const { person } = profile
    const date = describeDate(event.date)
    const changes = writeChanges(event, persons)
    const count = ownerIds.length + relatedIds.length + unplacedIds.length

    return (
      <PersonPage
        dialog={
          <QuestionDialog
            action={routes.persons.deleteEvent.href(
              { eventId: id, personId: person.id },
              { searchParams: toSearchParams(view) }
            )}
            closeHref={hrefToEvent(id, person.id, view)}
            nextFocusId={findNextEventLinkId(profile.events, id)}
            recordId={id}
          >
            <QuestionDialogTitle>Smazat událost?</QuestionDialogTitle>
            {/* Always here: a screen reader reads only what comes into a region it already knows. */}
            <div role="alert">
              {refusal !== undefined && (
                <FormFailure canRetry errors={[refusal]} />
              )}
              {isChanged && (
                <p mix={sentenceStyle}>
                  <strong>Událost se mezitím změnila.</strong> Nic se nesmazalo.
                  Zkontroluj, co se smaže.
                </p>
              )}
            </div>
            <input
              type="hidden"
              name={ASKED_VERSION}
              value={writeEventVersion(event)}
            />
            <div mix={[sidesStyle, eventStyle]}>
              <span>Zapsaná událost</span>
              <p>{writeEventTitle(event, persons)}</p>
              <p>
                {name !== null && `${type.name} · `}
                <span aria-hidden="true">{date.text}</span>
                <span mix={hiddenTextStyle}>{date.spoken ?? date.text}</span>
                {` · ${place ?? "místo neuvedeno"}`}
              </p>
            </div>
            <div mix={tallyStyle}>
              <section>
                <h3>Komu událost zmizí z časové osy</h3>
                {/* Safari takes a list without marks for no list. */}
                <ul role="list">
                  {writeLinked(event, persons).map(({ label, names }) => (
                    <li key={label}>
                      <b>{label}:</b> {names}
                    </li>
                  ))}
                </ul>
              </section>
              {changes.length > 0 && (
                <section>
                  <h3>Co se ještě změní</h3>
                  <ul role="list">
                    {changes.map(({ isText, label, text }) => (
                      <li data-is-text={isText ? "" : undefined} key={label}>
                        <b>{label}:</b> {text}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
            <p mix={sentenceStyle}>
              {count === 1
                ? "Osoba v archivu zůstane."
                : "Všechny osoby v archivu zůstanou."}
            </p>
            <p mix={noteStyle}>
              Po smazání se dole na 10 sekund objeví tlačítko Vrátit.
            </p>
            <QuestionDialogActions>
              <SubmitButton variant="failure" waitingLabel="Mazání…">
                Smazat událost
              </SubmitButton>
            </QuestionDialogActions>
          </QuestionDialog>
        }
        profile={profile}
        title="Smazat událost"
        view={view}
      />
    )
  }
}