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
import { DialogHeader } from "../../ui/dialog-header/component.tsx"
import { DialogTitle } from "../../ui/dialog-title/component.tsx"
import { Dialog } from "../../ui/dialog/component.tsx"
import { FieldGroupLabel } from "../../ui/field-group-label/component.tsx"
import { FieldTile } from "../../ui/field-tile/component.tsx"
import { FieldTiles } from "../../ui/field-tiles/component.tsx"
import { FieldLabel } from "../../ui/public/field-label/component.tsx"
import { FieldTextArea } from "../../ui/public/field-text-area/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { SubmitButton } from "../../ui/public/submit-button/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { type RelationshipWarning } from "../../utils/relationship-warnings.ts"
import { toOriginParams } from "./dialog-origin.ts"
import { type PersonValues } from "./person-form.ts"
import { PersonPage } from "./person-page.tsx"
import { PersonsPage } from "./persons-page.tsx"
import { hrefToList, hrefToPerson, toSearchParams } from "./persons-view.ts"
import { type OmittedIds } from "./public/find-omitted.ts"
import { RelationshipPreview } from "./public/relationship-preview.tsx"
import {
  PARTNERSHIPS,
  RELATIONSHIP_ROLES,
  type RelationshipRole,
  ROLE_LABELS,
} from "./public/relationship-role.ts"
import { type TypedPerson } from "./public/typed-person.ts"
import { RelationshipCircle } from "./relationship-circle.tsx"
import {
  CONFIRMED_WARNING,
  EMPTY_RELATIONSHIP,
  type RelationshipValues,
} from "./relationship-form.ts"
import { RelationshipWarnings } from "./relationship-warnings.tsx"
import { RelativeFields } from "./relative-fields.tsx"
import { selectAnswers } from "./warned-answers.ts"

/** What the form was opened from: a row of the list, or the page of the person. */
export type RelationshipOrigin =
  | { kind: "list"; persons: PersonList }
  | { kind: "person"; profile: PersonProfile; view: PersonListView }

type Props = {
  /** The database refused the relationship, not the form. */
  canRetry?: boolean
  /** Who was chosen as a parent or a child and cannot be, with the line from the ancestor down. */
  circle?: { ids: string[]; relativeId: string; type: "parent" | "child" }
  /** The keys the form was sent with, so that the same one can be sent again. */
  confirmedWarnings?: string[]
  errors?: FieldErrors
  /** The form has turned to a new person of the same name as somebody who cannot be chosen. */
  isNamesake?: boolean
  /** Who would be saved with the relationship, for the warnings to name. */
  newRelative?: NewPerson
  omittedIds: OmittedIds
  /** The page under the dialog, which every way out of it leads to. */
  origin: RelationshipOrigin
  /** Whom the relationship is added to. */
  person: PersonChoice
  /** Everybody else in the archive. */
  relatives: PersonChoice[]
  /** What the form was sent with, when it comes back with errors. */
  values?: RelationshipValues
  /** What is unlikely about the relationship and has not been confirmed. */
  warnings?: RelationshipWarning[]
}

const ROLE_DETAILS: Record<RelationshipRole, string> = {
  parent: "otec nebo matka",
  child: "syn nebo dcera",
  partner: "i bývalý partner",
  sibling: "bez zapsaného společného rodiče",
  "step-parent": "partner rodiče",
  "step-child": "dítě partnera",
}

const PARTNERSHIP_TEXTS: Record<
  (typeof PARTNERSHIPS)[number],
  { detail: string; label: string }
> = {
  spouse: { label: "Manželství", detail: "i po ovdovění" },
  partner: { label: "Partnerský vztah", detail: "bez sňatku" },
  "ex-spouse": { label: "Bývalé manželství", detail: "skončilo rozvodem" },
  "ex-partner": {
    label: "Bývalý partnerský vztah",
    detail: "skončil rozchodem",
  },
}

const partStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
  // The role alone decides whether its kind is asked for, so it does without a script too.
  '&:not(:has([name="role"][value="partner"]:checked)) > [data-when-partner]': {
    display: "none",
  },
})

/** The form of a relationship to a person, over their page or over the list of persons (14a). */
export function AddRelationshipPage(handle: Handle<Props>) {
  const previewId = `relationship-${handle.id}`

  return () => {
    const { canRetry, errors = {}, omittedIds, person } = handle.props
    const { confirmedWarnings = [], isNamesake = false } = handle.props
    const { origin, relatives } = handle.props
    const isUnsaved = handle.props.values !== undefined
    const values = handle.props.values ?? EMPTY_RELATIONSHIP
    const validFor = isWarned(handle.props) ? selectAnswers(values) : undefined
    const searchParams =
      origin.kind === "list"
        ? { ...toSearchParams(origin.persons.view), ...toOriginParams("list") }
        : toSearchParams(origin.view)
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
            <Field errors={errors["role"]} isRequired>
              <FieldGroupLabel>
                Kým je druhá osoba pro osobu {name}?
              </FieldGroupLabel>
              <FieldTiles name="role" defaultValue={values.role}>
                {RELATIONSHIP_ROLES.map((role, index) => (
                  <FieldTile
                    key={role}
                    isFocused={!isUnsaved && index === 0}
                    value={role}
                  >
                    <strong>{ROLE_LABELS[role]}</strong>
                    <small>{ROLE_DETAILS[role]}</small>
                  </FieldTile>
                ))}
              </FieldTiles>
            </Field>
            <div data-when-partner="">
              {/* Not `isRequired`: hidden at another role, it would stop the form without a word. */}
              <Field errors={errors["partnership"]} hint="Povinné.">
                <FieldGroupLabel>O jaký vztah jde?</FieldGroupLabel>
                <FieldTiles
                  columns={2}
                  name="partnership"
                  defaultValue={values.partnership}
                >
                  {PARTNERSHIPS.map((partnership) => (
                    <FieldTile key={partnership} value={partnership}>
                      <strong>{PARTNERSHIP_TEXTS[partnership].label}</strong>
                      <small>{PARTNERSHIP_TEXTS[partnership].detail}</small>
                    </FieldTile>
                  ))}
                </FieldTiles>
              </Field>
            </div>
          </div>
          <div mix={partStyle}>
            {/* Somebody new under an old name starts again, whatever was written in the fields. */}
            <div data-rmx-key={isNamesake ? "namesake" : "relative"}>
              <RelativeFields
                errors={errors}
                isNamesake={isNamesake}
                omittedIds={omittedIds}
                person={person}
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

/** What the preview says of anybody, because an island carries everything it is given to the browser. */
const toPreviewed = (choice: PersonChoice) => ({
  id: choice.id,
  firstName: choice.firstName,
  gender: choice.gender,
  lastName: choice.lastName,
  years: choice.years,
})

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
      />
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
  const { firstName, id, lastName, role, years } = person
  const title = "Přidat vztah"
  const dialog = (
    <Dialog
      closeHref={
        origin.kind === "list"
          ? hrefToList(origin.persons.view)
          : hrefToPerson(id, origin.view)
      }
      isUnsaved={values !== undefined}
      lossNotice={`Vztah k osobě ${writePersonName(firstName, lastName)} ani vyplněné údaje se neuloží.`}
      recordId={id}
    >
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <p>
          k osobě{" "}
          <strong>
            {writePersonName(firstName, lastName, role ?? undefined)}
          </strong>{" "}
          · <span aria-hidden="true">{years.text}</span>
          <span mix={hiddenTextStyle}>{years.spoken}</span>
        </p>
      </DialogHeader>
      {content}
    </Dialog>
  )
  return origin.kind === "list" ? (
    <PersonsPage dialog={dialog} persons={origin.persons} title={title} />
  ) : (
    <PersonPage
      dialog={dialog}
      profile={origin.profile}
      title={title}
      view={origin.view}
    />
  )
}