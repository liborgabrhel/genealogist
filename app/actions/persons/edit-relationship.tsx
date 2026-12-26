import { createAction } from "remix/router"

import { findChangeRefusals } from "../../data/change-refusals.server.ts"
import { findPersonChoices } from "../../data/person-choices.server.ts"
import { findPersonProfile } from "../../data/person-profile.server.ts"
import { findRelationship } from "../../data/relationships.server.ts"
import { type AppContext } from "../../router.ts"
import { routes } from "../../routes.ts"
import { readTexts } from "../../utils/form-values.ts"
import { redirectWithMessage } from "../../utils/message.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { type RelationshipType } from "../../utils/public/relationship-types.ts"
import { renderMissingRecord } from "../missing-record.tsx"
import { changeRelationship } from "./change-relationship.ts"
import {
  EditRelationshipPage,
  toChangeValues,
  type UnsavedChange,
} from "./edit-relationship-page.tsx"
import { hrefToRelationships, readPersonsView } from "./persons-view.ts"
import {
  CONFIRMED_WARNING,
  parseRelationshipAnswers,
  readRelationshipValues,
} from "./relationship-form.ts"
import { writeChangeRefusal } from "./relationship-sentences.ts"
import { describeSaved } from "./saved-relationship-message.ts"

/** Shows the form of a relationship filled in with what the archive has (14v). */
export const openRelationship = createAction(
  routes.persons.editRelationship,
  (context) => renderForm(context, context.params.relationshipId)
)

/** Saves the relationship from both sides, or returns the form with what is wrong with it (14w). */
export const submitRelationship = createAction(
  routes.persons.updateRelationship,
  async (context) => {
    const { database, formData, params, url } = context
    const { relationshipId: id } = params
    const values = readRelationshipValues(formData)
    const { errors, relationship } = parseRelationshipAnswers(formData)
    if (relationship === undefined) {
      return renderForm(context, id, { errors, values }, 400)
    }

    const confirmedWarnings = readTexts(formData, CONFIRMED_WARNING)
    const outcome = await changeRelationship(
      database,
      id,
      relationship,
      confirmedWarnings
    )
    switch (outcome.kind) {
      case "saved": {
        const view = readPersonsView(url)
        return redirectWithMessage(
          hrefToRelationships(outcome.relationship.personId, view),
          describeSaved(outcome, view)
        )
      }
      case "missing":
        return renderMissingRecord(context, { id, kind: "relationship" })
      case "refused":
        return renderForm(
          context,
          id,
          {
            canRetry: true,
            confirmedWarnings,
            errors: { "": [outcome.reason] },
            values,
          },
          503
        )
      case "unconfirmed":
        return renderForm(
          context,
          id,
          { values, warnings: outcome.warnings },
          400
        )
      case "unfit":
        return renderForm(
          context,
          id,
          { ...describeRefusal(outcome, relationship.type), values },
          400
        )
    }
  }
)

async function renderForm(
  { database, render, url }: Pick<AppContext, "database" | "render" | "url">,
  id: string,
  unsaved: UnsavedChange = {},
  status = 200
) {
  const relationship = await findRelationship(database, id)
  const profile =
    relationship && (await findPersonProfile(database, relationship.personId))
  if (relationship === null || profile === null) {
    return renderMissingRecord({ render }, { id, kind: "relationship" })
  }
  const choices = await findPersonChoices(database)
  const { isRefused = false, values } = unsaved
  return render(
    <EditRelationshipPage
      {...unsaved}
      people={new Map(choices.map((choice) => [choice.id, choice]))}
      profile={profile}
      refusals={await findChangeRefusals(database, relationship)}
      relationship={relationship}
      // What was refused cannot be chosen, so the form goes back to what the archive has.
      values={
        isRefused
          ? { ...toChangeValues(relationship), note: values!.note }
          : values
      }
      view={readPersonsView(url)}
    />,
    { status }
  )
}

type Unfit = Extract<
  Awaited<ReturnType<typeof changeRelationship>>,
  { kind: "unfit" }
>

function describeRefusal(
  { person, refusal, relative }: Unfit,
  type: RelationshipType
): UnsavedChange {
  // Nobody has a relationship to themselves in the archive.
  if (refusal.reason === "self") return { isRefused: true }
  if (refusal.reason === "cycle") {
    return {
      // Nobody else can stand on a line of parents and children twice.
      circle: { ids: refusal.line, type: type as "parent" | "child" },
      isRefused: true,
    }
  }
  const sentence = writeChangeRefusal(refusal, {
    personName: writePersonName(person.first_name, person.last_name),
    relative: {
      gender: relative.gender,
      name: writePersonName(relative.first_name, relative.last_name),
    },
    type,
  })
  return { errors: { "": [sentence] }, isRefused: true }
}