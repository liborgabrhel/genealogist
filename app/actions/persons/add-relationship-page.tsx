import { css, type Handle, type RemixNode } from "remix/component"

import {
  type PersonList,
  type PersonListView,
} from "../../data/person-list.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { type NewPerson } from "../../data/persons.server.ts"
import { routes } from "../../routes.ts"
import { AnswerWording } from "../../ui/answer-wording/component.tsx"
import { DialogBody } from "../../ui/dialog-body/component.tsx"
import { DialogFooter } from "../../ui/dialog-footer/component.tsx"
import { DialogForm } from "../../ui/dialog-form/component.tsx"
import { Dialog } from "../../ui/dialog/component.tsx"
import { FieldLabel } from "../../ui/public/field-label/component.tsx"
import { FieldTextArea } from "../../ui/public/field-text-area/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { FORM_BESIDE_ID } from "../../ui/form-beside/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { type RelationshipWarning } from "../../utils/relationship-warnings.ts"
import { toOriginParams, toTreeOriginParams } from "./dialog-origin.ts"
import { toEventLinkId } from "./event-link-id.ts"
import {
  type ArchiveEventOrigin,
  type ArchiveOriginAddress,
  EventOriginPage,
  getPersonsView,
  hrefToEventOrigin,
  toEventOriginParams,
} from "./event-origin.tsx"
import { type PersonValues } from "./person-form.ts"
import {
  hrefToPersonOrigin,
  type PersonOrigin,
  type PersonOriginAddress,
  PersonOriginPage,
} from "./person-origin.tsx"
import { PersonsPage } from "./persons-page.tsx"
import {
  hrefToList,
  hrefToRelationships,
  toSearchParams,
} from "./persons-view.ts"
import { type OmittedIds } from "./public/find-omitted.ts"
import { RelationshipPreview } from "./public/relationship-preview.tsx"
import { RELATIONSHIP_ROLES } from "./public/relationship-role.ts"
import { type TypedPerson, toPreviewed } from "./public/typed-person.ts"
import { RelationshipCircle } from "./relationship-circle.tsx"
import { RelationshipDialogHeader } from "./relationship-dialog-header.tsx"
import {
  CONFIRMED_WARNING,
  EMPTY_RELATIONSHIP,
  type RelationshipValues,
} from "./relationship-form.ts"
import {
  type RelationshipPreset,
  toRelationshipPresetParams,
} from "./relationship-preset.ts"
import { RelationshipRoleFields } from "./relationship-role-fields.tsx"
import { RelationshipWarnings } from "./relationship-warnings.tsx"
import { RelationshipsLink } from "./relationships-link.tsx"
import { RelationshipsPage } from "./relationships-page.tsx"
import { RelativeFields } from "./relative-fields.tsx"
import { StepSiblingAdvice } from "./step-sibling-advice.tsx"
import { selectAnswers } from "./warned-answers.ts"

/**
 * What the form was opened from: a row of the list, the overview of the relationships of the person,
 * their page, the tree around them, or the page of all events, when their wedding was corrected there.
 */
export type RelationshipOrigin =
  | { kind: "list"; persons: PersonList; view: PersonListView }
  | { kind: "relationships"; profile: PersonProfile; view: PersonListView }
  | PersonOrigin
  | ArchiveEventOrigin

/** What the address of the form says about that page. */
export type RelationshipOriginAddress =
  | { kind: "list"; view: PersonListView }
  | { kind: "relationships"; view: PersonListView }
  | PersonOriginAddress
  | ArchiveOriginAddress

type Props = {
  /** The database refused the relationship, not the form. */
  canRetry?: boolean
  /** Who was chosen as a parent or a child and cannot be, with the line from the ancestor down. */
  circle?: { ids: string[]; relativeId: string; type: "parent" | "child" }
  /** The keys the form was sent with, so that the same one can be sent again. */
  confirmedWarnings?: string[]
  errors?: FieldErrors
  /** The archive says already what the two are, and the overview of the relationships shows it. */
  isKnown?: boolean
  /** The form has turned to a new person of the same name as somebody who cannot be chosen. */
  isNamesake?: boolean
  /** Who would be saved with the relationship, for the warnings to name. */
  newRelative?: NewPerson
  omittedIds: OmittedIds
  /** The page under the dialog, which every way out of it leads to. */
  origin: RelationshipOrigin
  /** Whom the relationship is added to. */
  person: PersonChoice
  /** What the form opens with chosen, because the address says it. Nobody has written it. */
  preset?: RelationshipPreset
  /** Everybody else in the archive. */
  relatives: PersonChoice[]
  /** What the form was sent with, when it comes back with errors. */
  values?: RelationshipValues
  /** What is unlikely about the relationship and has not been confirmed. */
  warnings?: RelationshipWarning[]
}

const partStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
})

/** The form nobody has written in yet. Whoever cannot be chosen any more is not in it. */
function toPresetValues({
  omittedIds,
  preset,
  relatives,
}: Props): RelationshipValues {
  if (preset === undefined) return EMPTY_RELATIONSHIP
  const { partnership = "", relativeId = "", role } = preset
  const canBeChosen =
    relatives.some(({ id }) => id === relativeId) &&
    !omittedIds[role].includes(relativeId)
  return {
    ...EMPTY_RELATIONSHIP,
    partnership,
    relative: canBeChosen ? relativeId : "",
    role,
  }
}

/** The form of a relationship to a person, over the page it was opened from (14a). */
export function AddRelationshipPage(handle: Handle<Props>) {
  const previewId = `relationship-${handle.id}`
  const relationshipId = `${previewId}-kind`

  return () => {
    const { canRetry, errors = {}, omittedIds, person } = handle.props
    const { confirmedWarnings = [], isNamesake = false } = handle.props
    const { origin, preset, relatives } = handle.props
    const isUnsaved = handle.props.values !== undefined
    const values = handle.props.values ?? toPresetValues(handle.props)
    const validFor = isWarned(handle.props) ? selectAnswers(values) : undefined
    const view = getPersonsView(origin)
    const searchParams = {
      ...writeOrigin(origin, person.id),
      ...(preset !== undefined && toRelationshipPresetParams(preset)),
    }
    const name = writePersonName(person.firstName, person.lastName)

    return renderOver(
      handle.props,
      <DialogForm
        action={routes.persons.createRelationship.href(
          { personId: person.id },
          { searchParams }
        )}
        canRetry={canRetry}
        errors={errors[""]}
        errorsLink={
          handle.props.isKnown && (
            <RelationshipsLink
              personId={person.id}
              personName={name}
              view={view}
            />
          )
        }
        notice={renderNotice(handle.props, validFor)}
      >
        <DialogBody>
          <div mix={partStyle}>
            {confirmedWarnings.map((key) => (
              <input
                key={key}
                type="hidden"
                name={CONFIRMED_WARNING}
                value={key}
              />
            ))}
            <RelationshipRoleFields
              errors={errors}
              focusedRole={
                isUnsaved ? undefined : (preset?.role ?? RELATIONSHIP_ROLES[0])
              }
              isRequired
              question={`Kým je druhá osoba pro osobu ${name}?`}
              siblingAdvice={<StepSiblingAdvice personName={name} />}
              values={values}
            />
          </div>
          <div mix={partStyle}>
            {/* Somebody new under an old name starts again, whatever was written in the fields. */}
            <div data-rmx-key={isNamesake ? "namesake" : "relative"}>
              <RelativeFields
                errors={errors}
                isNamesake={isNamesake}
                omittedIds={omittedIds}
                person={person}
                // With the person chosen too, no question is left to go on to.
                presetRole={
                  isUnsaved || values.relative !== "" ? undefined : preset?.role
                }
                relationshipId={relationshipId}
                relatives={relatives}
                values={values}
              />
            </div>
            <RelationshipPreview
              defaultAnswers={{
                isNew:
                  relatives.length === 0 || values.relativeSource === "new",
                newRelative: toTypedPerson(values.newRelative),
                partnership: values.partnership,
                relative: values.relative,
                role: values.role,
              }}
              id={previewId}
              omittedIds={omittedIds}
              person={toPreviewed(person)}
              persons={relatives.map(toPreviewed)}
              relationshipId={relationshipId}
            />
            <Field
              errors={errors["note"]}
              hint="Třeba odkud to víš nebo co je nejisté."
            >
              <FieldLabel>Poznámka ke vztahu</FieldLabel>
              <FieldTextArea name="note" defaultValue={values.note} />
            </Field>
          </div>
        </DialogBody>
        <DialogFooter>
          <SubmitButton describedBy={previewId} waitingLabel="Ukládání…">
            {validFor === undefined ? (
              "Uložit"
            ) : (
              <AnswerWording validFor={validFor}>
                <span>Uložit i tak</span>
                <span>Uložit</span>
              </AnswerWording>
            )}
          </SubmitButton>
        </DialogFooter>
      </DialogForm>
    )
  }
}

const isWarned = ({ warnings = [] }: Props) => warnings.length > 0

function writeOrigin(origin: RelationshipOrigin, personId: string) {
  if (origin.kind === "events") return toEventOriginParams(origin)
  const list = toSearchParams(origin.view)
  if (origin.kind === "person") return list
  return origin.kind === "tree"
    ? {
        ...list,
        ...toTreeOriginParams(origin.tree.anchor.id, personId, origin.treeView),
      }
    : { ...list, ...toOriginParams(origin.kind) }
}

const toTypedPerson = (values: PersonValues): TypedPerson => ({
  birth: { date: values.birth.date },
  death: { date: values.death.date },
  firstName: values.firstName,
  gender: values.gender,
  isAlive: values.isAlive,
  lastName: values.lastName,
})

/** What takes more than a sentence: the circle, or the warnings to confirm. */
function renderNotice(props: Props, validFor: string | undefined) {
  const { circle, person, relatives, values, warnings = [] } = props
  const people = new Map([person, ...relatives].map((each) => [each.id, each]))
  if (circle !== undefined) {
    const { ids, relativeId, type } = circle
    return (
      <RelationshipCircle
        // Somebody may have been deleted since the line was found.
        line={ids.flatMap((id) => people.get(id) ?? [])}
        person={person}
        relativeId={relativeId}
        type={type}
      >
        <RelationshipsLink
          personId={person.id}
          personName={writePersonName(person.firstName, person.lastName)}
          view={getPersonsView(props.origin)}
        />
      </RelationshipCircle>
    )
  }
  if (validFor === undefined) return undefined
  return (
    <RelationshipWarnings
      newRelative={props.newRelative}
      people={people}
      role={values?.role === "child" ? "child" : "parent"}
      validFor={validFor}
      warnings={warnings}
    />
  )
}

/** The dialog over the page it was opened from, with what it holds under its header. */
function renderOver({ origin, person, values }: Props, content: RemixNode) {
  const { firstName, id, lastName } = person
  const title = "Přidat vztah"
  const pagePersonId = origin.kind === "tree" ? origin.tree.anchor.id : id
  const dialog = (
    <Dialog
      closeHref={hrefToOrigin(origin, pagePersonId)}
      isUnsaved={values !== undefined}
      lossNotice={`Vztah k osobě ${writePersonName(firstName, lastName)} ani vyplněné údaje se neuloží.`}
      nextFocusId={
        origin.kind !== "events"
          ? undefined
          : origin.eventId !== undefined
            ? toEventLinkId(origin.eventId)
            : // The strip of the form has led here, and offers nothing once it is saved (15f).
              origin.view.entry && FORM_BESIDE_ID
      }
      recordId={id}
    >
      <RelationshipDialogHeader person={person} title={title} />
      {content}
    </Dialog>
  )
  if (origin.kind === "events") {
    return <EventOriginPage dialog={dialog} origin={origin} title={title} />
  }
  if (origin.kind === "list") {
    return (
      <PersonsPage dialog={dialog} persons={origin.persons} title={title} />
    )
  }
  if (origin.kind === "relationships") {
    const { profile, view } = origin
    return (
      <RelationshipsPage
        dialog={dialog}
        profile={profile}
        title={title}
        view={view}
      />
    )
  }
  return <PersonOriginPage dialog={dialog} origin={origin} title={title} />
}

/**
 * Where the form leads back to, whether it is closed or saved.
 *
 * @param personId Whose page or tree it is, which may be another person than the form is about.
 */
export function hrefToOrigin(
  origin: RelationshipOriginAddress,
  personId: string
): string {
  if (origin.kind === "events") return hrefToEventOrigin(origin)
  if (origin.kind === "list") return hrefToList(origin.view)
  return origin.kind === "relationships"
    ? hrefToRelationships(personId, origin.view)
    : hrefToPersonOrigin(origin, personId)
}