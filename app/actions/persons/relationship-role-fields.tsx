import { css, type Handle, type RemixNode } from "remix/component"

import { FieldGroupLabel } from "../../ui/field-group-label/component.tsx"
import { FieldTile } from "../../ui/field-tile/component.tsx"
import { FieldTiles } from "../../ui/field-tiles/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import {
  PARTNERSHIPS,
  RELATIONSHIP_ROLES,
  type RelationshipRole,
  ROLE_LABELS,
} from "./public/relationship-role.ts"
import { type RelationshipValues } from "./relationship-form.ts"

type Props = {
  errors: FieldErrors
  /** The option that takes the focus when the form opens, without being chosen by it. */
  focusedRole?: string
  hint?: string
  /** Nothing is chosen yet. Of a relationship in the archive something always is. */
  isRequired?: boolean
  /** Who the other person is to whom. */
  question: string
  /** What cannot be chosen, which the `hint` gives the reason for. */
  refusedRoles?: RelationshipRole[]
  /** A `StepSiblingAdvice`, in sight only while a sibling is chosen. */
  siblingAdvice: RemixNode
  values: Pick<RelationshipValues, "partnership" | "role">
}

const ROLE_DETAILS: Record<RelationshipRole, string> = {
  parent: "otec nebo matka",
  child: "syn nebo dcera",
  partner: "i bývalý partner",
  sibling: "společný rodič v archivu chybí",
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

const fieldsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-4)",
  // The role alone decides what comes with it, so it does without a script too.
  '&:not(:has([name="role"][value="partner"]:checked)) > [data-when-partner]': {
    display: "none",
  },
  '&:not(:has([name="role"][value="sibling"]:checked)) > [data-when-sibling]': {
    display: "none",
  },
})

/** What the other person is, of a partner which kind (14a, 14f) and of a sibling what they may be. */
export function RelationshipRoleFields(handle: Handle<Props>) {
  return () => {
    const { errors, focusedRole, hint, isRequired, question } = handle.props
    const { refusedRoles = [], siblingAdvice, values } = handle.props
    return (
      <div mix={fieldsStyle}>
        <Field errors={errors["role"]} hint={hint} isRequired={isRequired}>
          <FieldGroupLabel>{question}</FieldGroupLabel>
          <FieldTiles name="role" defaultValue={values.role}>
            {RELATIONSHIP_ROLES.map((role) => {
              const isRefused = refusedRoles.includes(role)
              return (
                <FieldTile
                  key={role}
                  isDisabled={isRefused}
                  isFocused={role === focusedRole}
                  value={role}
                >
                  <strong>{ROLE_LABELS[role]}</strong>
                  <small>
                    {isRefused ? "nejde vybrat" : ROLE_DETAILS[role]}
                  </small>
                </FieldTile>
              )
            })}
          </FieldTiles>
        </Field>
        <div data-when-sibling="">{siblingAdvice}</div>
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
    )
  }
}