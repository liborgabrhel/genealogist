import { css, type Handle } from "remix/component"

import { Switch } from "../../ui/public/switch/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { CorePersonFields } from "./core-person-fields.tsx"
import { type OmittedIds } from "./public/find-omitted.ts"
import { RelatedPerson } from "./public/related-person.tsx"
import { type RelationshipRole } from "./public/relationship-role.ts"
import { NEW_PERSON_LABEL } from "./public/relative-sentences.ts"
import { NEW_SOURCE_SELECTOR } from "./public/relative-source.ts"
import { type RelationshipValues } from "./relationship-form.ts"

type Props = {
  errors: FieldErrors
  /** The role that is chosen when the form opens, so that who it is comes as the first question (14e). */
  presetRole: RelationshipRole | undefined
  /** The id of what says who they will be to whom, while it is not known who they are. */
  relationshipId: string
  /** The new person comes with the name of somebody else, and goes on from there. */
  isNamesake: boolean
  omittedIds: OmittedIds
  /** Whom the relationship is added to. */
  person: PersonChoice
  /** Everybody else in the archive. */
  relatives: PersonChoice[]
  values: RelationshipValues
}

/* The switch alone decides what is seen, so it does without a script too. */
const groupStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  "& > [data-when-new]": { display: "none" },
  [`&:has(${NEW_SOURCE_SELECTOR})`]: {
    "& > [data-when-archive]": { display: "none" },
    "& > [data-when-new]": {
      display: "grid",
      gridTemplateColumns: "minmax(0, 1fr)",
      gap: "var(--space-4)",
    },
  },
  "& > [data-when-new] > p": {
    // Right under the heading, as a hint is under its control.
    margin: "calc(-1 * var(--space-2)) 0 0",
    color: "var(--text-muted)",
    font: "var(--type-hint)",
  },
})

const headingStyle = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "var(--space-3)",
  minHeight: "24px",
  "& > h3": { font: "var(--type-name)" },
  "@media (pointer: coarse)": { minHeight: "44px" },
})

/** The other person of a relationship: somebody in the archive, or a new one saved with it (14o). */
export function RelativeFields(handle: Handle<Props>) {
  const headingId = `relative-${handle.id}`
  const noteId = `${headingId}-note`

  return () => {
    const { errors, isNamesake, omittedIds, person } = handle.props
    const { presetRole, relationshipId, relatives, values } = handle.props
    const isAlone = relatives.length === 0
    const isNew = values.relativeSource === "new"
    const isAnswered = presetRole !== undefined
    // The sentence that nobody is left stands where the search would.
    const isNobodyLeft =
      isAnswered && omittedIds[presetRole].length === relatives.length
    return (
      <div mix={groupStyle}>
        <div mix={headingStyle}>
          <h3 id={headingId}>Druhá osoba</h3>
          {isAlone ? (
            <input type="hidden" name="relativeSource" value="new" />
          ) : (
            <Switch
              name="relativeSource"
              data-first-question={isNobodyLeft ? "" : undefined}
              defaultChecked={isNew}
              value="new"
            >
              {NEW_PERSON_LABEL}
            </Switch>
          )}
        </div>
        {!isAlone && (
          // The focus may skip the role, so a screen reader hears here what is chosen.
          <div
            aria-describedby={relationshipId}
            aria-labelledby={headingId}
            data-when-archive=""
            role="group"
          >
            <RelatedPerson
              defaultAnswers={{
                isNew,
                relative: values.relative,
                role: values.role,
              }}
              errors={errors["relative"]}
              isFirstQuestion={isAnswered && !isNobodyLeft}
              omittedIds={omittedIds}
              person={person}
              persons={relatives}
            />
          </div>
        )}
        <div
          aria-describedby={`${relationshipId} ${noteId}`}
          aria-labelledby={headingId}
          data-when-new=""
          role="group"
        >
          <p id={noteId}>
            {isAlone && "V archivu není nikdo další. "}
            Nová osoba se uloží až spolu se vztahem. Stačí příjmení.
          </p>
          <CorePersonFields
            errors={errors}
            isFirstQuestion={isAnswered && isAlone}
            isFocused={isNamesake}
            isHideable={!isAlone}
            values={values.newRelative}
          />
        </div>
      </div>
    )
  }
}