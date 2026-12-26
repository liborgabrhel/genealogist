import { css, type Handle } from "remix/component"

import { type PersonListView } from "../../data/person-list.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { type Refusal } from "../../data/relationship-refusal.server.ts"
import { type StoredRelationship } from "../../data/relationships.server.ts"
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
import { type FieldErrors } from "../../utils/form-values.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { type RelationshipType } from "../../utils/public/relationship-types.ts"
import { type RelationshipWarning } from "../../utils/relationship-warnings.ts"
import { hrefToRelationships, toSearchParams } from "./persons-view.ts"
import { RelationshipPreview } from "./public/relationship-preview.tsx"
import {
  RELATIONSHIP_ROLES,
  type RelationshipRole,
  toFormRole,
  toRelationshipType,
} from "./public/relationship-role.ts"
import { toPreviewed } from "./public/typed-person.ts"
import { RelationshipCircle } from "./relationship-circle.tsx"
import { RelationshipDialogHeader } from "./relationship-dialog-header.tsx"
import {
  CONFIRMED_WARNING,
  type RelationshipValues,
} from "./relationship-form.ts"
import { RelationshipRoleFields } from "./relationship-role-fields.tsx"
import { writeRoleRefusal } from "./relationship-sentences.ts"
import { RelationshipWarnings } from "./relationship-warnings.tsx"
import { RelationshipsPage } from "./relationships-page.tsx"
import { StepSiblingAdvice } from "./step-sibling-advice.tsx"
import { selectRole } from "./warned-answers.ts"

/** What the form of a relationship in the archive asks. Who the other person is stays. */
export type ChangeValues = Pick<
  RelationshipValues,
  "note" | "partnership" | "role"
>

/** Why the form came back instead of being saved. */
export type UnsavedChange = {
  /** The database refused the change, not the form. */
  canRetry?: boolean
  /** What the other person cannot become, with the line from the ancestor down. */
  circle?: { ids: string[]; type: "parent" | "child" }
  /** The keys the form was sent with, so that the same one can be sent again. */
  confirmedWarnings?: string[]
  errors?: FieldErrors
  /** The change was refused, and the form is back at what the archive has. */
  isRefused?: boolean
  /** What the form was sent with. */
  values?: ChangeValues
  /** What is unlikely about the change and has not been confirmed. */
  warnings?: RelationshipWarning[]
}

type Props = UnsavedChange & {
  /** Everybody in the archive, by their id. */
  people: Map<string, PersonChoice>
  /** Whose overview lies under the dialog. */
  profile: PersonProfile
  /** What the relationship cannot become. */
  refusals: Map<RelationshipType, Refusal>
  relationship: StoredRelationship
  /** The list on the way to which the overview is. */
  view: PersonListView
}

const partStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
})

/** The form of a relationship that is in the archive, over the overview it is in (14v). */
export function EditRelationshipPage(handle: Handle<Props>) {
  const previewId = `relationship-${handle.id}`

  return () => {
    const { canRetry, errors = {}, isRefused = false } = handle.props
    const { confirmedWarnings = [], people, profile } = handle.props
    const { relationship, view, warnings = [] } = handle.props
    const { id, personId } = relationship
    const person = people.get(personId)!
    const relative = people.get(relationship.relativeId)!
    const name = nameOf(person)
    const isUnsaved = handle.props.values !== undefined
    const values = handle.props.values ?? toChangeValues(relationship)
    const refusedRoles = findRefusedRoles(handle.props)
    const validFor = warnings.length > 0 ? selectRole(values.role) : undefined
    const title = "Upravit vztah"

    return (
      <RelationshipsPage
        dialog={
          <Dialog
            closeHref={hrefToRelationships(personId, view)}
            isUnsaved={isUnsaved}
            lossNotice={`Změny vztahu k osobě ${name} se neuloží.`}
            recordId={id}
          >
            <RelationshipDialogHeader
              isTitleFocused={!isUnsaved}
              person={person}
              title={title}
            />
            <DialogForm
              action={routes.persons.updateRelationship.href(
                { relationshipId: id },
                { searchParams: toSearchParams(view) }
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
                  {/* What was refused is not chosen any more, whatever the browser holds. */}
                  <div
                    data-rmx-key={
                      isRefused ? `refused ${refusedRoles.join(" ")}` : "roles"
                    }
                  >
                    <RelationshipRoleFields
                      errors={errors}
                      focusedRole={isRefused ? values.role : undefined}
                      hint={writeHint(handle.props, refusedRoles)}
                      question={`Kým je ${nameOf(relative)} pro osobu ${name}?`}
                      refusedRoles={refusedRoles}
                      siblingAdvice={
                        <StepSiblingAdvice
                          personName={name}
                          relative={{
                            name: nameOf(relative),
                            written:
                              relationship.type === "sibling"
                                ? { hasNote: relationship.note !== null }
                                : undefined,
                          }}
                        />
                      }
                      values={values}
                    />
                  </div>
                </div>
                <div mix={partStyle}>
                  <RelationshipPreview
                    defaultAnswers={{
                      partnership: values.partnership,
                      role: values.role,
                    }}
                    id={previewId}
                    person={toPreviewed(person)}
                    relative={toPreviewed(relative)}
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
          </Dialog>
        }
        profile={profile}
        title={title}
        view={view}
      />
    )
  }
}

/** The relationship as the form asks for it. */
export function toChangeValues({
  note,
  type,
}: Pick<StoredRelationship, "note" | "type">): ChangeValues {
  const role = toFormRole(type)
  return {
    note: note ?? "",
    partnership: role === "partner" ? type : "",
    role,
  }
}

const nameOf = ({ firstName, lastName }: PersonChoice) =>
  writePersonName(firstName, lastName)

/** The roles that nothing can be saved with. The one the archive has is never among them. */
function findRefusedRoles({
  refusals,
  relationship,
}: Props): RelationshipRole[] {
  const current = toFormRole(relationship.type)
  return RELATIONSHIP_ROLES.filter(
    (role) => role !== current && findRoleRefusal(role, refusals) !== undefined
  )
}

/** Partners of one kind are refused like those of any other. */
function findRoleRefusal(
  role: RelationshipRole,
  refusals: Map<RelationshipType, Refusal>
): Refusal | undefined {
  return refusals.get(toRelationshipType(role, "spouse")!)
}

/** Why some roles cannot be chosen, and what to do when it is about somebody else. */
function writeHint(
  { people, refusals, relationship }: Props,
  refusedRoles: RelationshipRole[]
): string {
  const { personId, relativeId } = relationship
  const relative = people.get(relativeId)!
  const pair = {
    personName: nameOf(people.get(personId)!),
    relative: { gender: relative.gender, name: nameOf(relative) },
  }
  return [
    ...refusedRoles.flatMap((role) => {
      const refusal = findRoleRefusal(role, refusals)
      return refusal === undefined || refusal.reason === "self"
        ? []
        : [writeRoleRefusal(role, refusal, pair)]
    }),
    "Druhou osobu tu vyměnit nejde. Pokud jde o jinou osobu, zavři formulář, v přehledu vztah smaž a přidej nový.",
  ].join(" ")
}

/** What takes more than a sentence: the circle, or the warnings to confirm. */
function renderNotice(props: Props, validFor: string | undefined) {
  const { circle, people, relationship, values, warnings = [] } = props
  if (circle !== undefined) {
    return (
      <RelationshipCircle
        isChange
        // Somebody may have been deleted since the line was found.
        line={circle.ids.flatMap((id) => people.get(id) ?? [])}
        person={people.get(relationship.personId)!}
        relativeId={relationship.relativeId}
        type={circle.type}
      />
    )
  }
  if (validFor === undefined) return undefined
  return (
    <RelationshipWarnings
      isChange
      people={people}
      role={values?.role === "child" ? "child" : "parent"}
      validFor={validFor}
      warnings={warnings}
    />
  )
}