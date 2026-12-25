import { css, type Handle } from "remix/component"

import {
  type LifeEventKey,
  type RecordedLifeEvent,
} from "../../data/life-events.server.ts"
import { FieldInput } from "../../ui/public/field-input/component.tsx"
import { FieldLabel } from "../../ui/public/field-label/component.tsx"
import { Field } from "../../ui/public/field/component.tsx"
import { Switch } from "../../ui/public/switch/component.tsx"
import { type FieldErrors } from "../../utils/form-values.ts"
import { lifeEventFieldName, type LifeEventValues } from "./life-event-form.ts"
import { describeRecorded, describeRemoval } from "./life-event-sentences.ts"
import { DEATH_TO_REMOVE } from "./person-form.ts"
import { LifeEventDate } from "./public/life-event-date.tsx"

type Props = {
  errors: FieldErrors
  /** Only at a death: whether the switch _Žijící_, which hides it, is on. */
  isAlive?: boolean
  lifeEvent: LifeEventKey
  /** What the archive has. */
  recorded: RecordedLifeEvent | null
  values: LifeEventValues
}

const TEXTS: Record<
  LifeEventKey,
  { date: string; heading: string; place: string }
> = {
  birth: {
    heading: "Narození",
    date: "Datum narození",
    place: "Místo narození",
  },
  death: { heading: "Úmrtí", date: "Datum úmrtí", place: "Místo úmrtí" },
}

/* The switch alone decides what is seen, so it does without a script too. */
const groupStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  minWidth: 0,
  "& [data-when-living]": { display: "none" },
  "&:has([role=switch]:checked)": {
    "& [data-when-living]": { display: "block" },
    "& > [data-when-deceased]": { display: "none" },
  },
  "@media (width < 48rem)": {
    "& + &": {
      paddingTop: "var(--space-6)",
      borderTop: "1px solid var(--border-default)",
    },
  },
})

const headingStyle = css({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: "var(--space-3)",
  minHeight: "24px",
  "& > h3": { font: "var(--type-name)" },
  // As high as the switch in the other group, which a finger needs larger.
  "@media (pointer: coarse)": { minHeight: "44px" },
})

const fieldsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
})

/* What the archive knows and no field shows (02b). */
const factsStyle = css({
  display: "grid",
  gap: "var(--space-2)",
  paddingLeft: "10px",
  borderLeft: "2px solid var(--border-strong)",
  color: "var(--text-muted)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  "& > p": { margin: 0 },
})

const livingStyle = css({
  color: "var(--text-muted)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  '& > [data-tone="warning"]': {
    padding: "10px 12px",
    border: "1px solid var(--warning-line)",
    borderRadius: "var(--radius-row)",
    backgroundColor: "var(--warning-tint)",
    color: "var(--warning-text)",
  },
})

/** The birth or the death of a person: a date, a place and what else hangs on it (12g). */
export function LifeEventFields(handle: Handle<Props>) {
  const headingId = `life-event-${handle.id}`
  const factsId = `${headingId}-facts`

  return () => {
    const { errors, isAlive, lifeEvent, recorded, values } = handle.props
    const texts = TEXTS[lifeEvent]
    const facts = recorded === null ? [] : describeRecorded(lifeEvent, recorded)
    const nameOf = (name: keyof LifeEventValues) =>
      lifeEventFieldName(lifeEvent, name)

    return (
      <div aria-labelledby={headingId} mix={groupStyle} role="group">
        <div mix={headingStyle}>
          <h3 id={headingId}>{texts.heading}</h3>
          {isAlive !== undefined && (
            <Switch name="isAlive" defaultChecked={isAlive}>
              Žijící
            </Switch>
          )}
        </div>

        <div data-when-deceased="" mix={fieldsStyle}>
          <LifeEventDate
            defaultValue={values.date}
            describedBy={facts.length > 0 ? factsId : undefined}
            errors={errors[nameOf("date")]}
            label={texts.date}
            name={nameOf("date")}
            recordedText={values.recordedDate}
          />
          <Field errors={errors[nameOf("place")]}>
            <FieldLabel>{texts.place}</FieldLabel>
            <FieldInput name={nameOf("place")} defaultValue={values.place} />
          </Field>
          {facts.length > 0 && (
            <div id={factsId} mix={factsStyle}>
              {facts.map((sentence) => (
                <p key={sentence}>{sentence}</p>
              ))}
            </div>
          )}
          {(["recordedDate", "recordedPlace"] as const).map((name) => (
            <input
              key={name}
              type="hidden"
              name={nameOf(name)}
              value={values[name]}
            />
          ))}
        </div>

        {isAlive !== undefined && (
          <div mix={livingStyle} role="status">
            {recorded === null ? (
              <div data-when-living="">
                Úmrtí zapíšeš, když přepínač vypneš.
              </div>
            ) : (
              <div data-tone="warning" data-when-living="">
                {describeRemoval(recorded)}
                {/* Only what the sentence names is taken away, not a death written since. */}
                <input
                  type="hidden"
                  name={DEATH_TO_REMOVE}
                  value={recorded.id}
                />
              </div>
            )}
          </div>
        )}
      </div>
    )
  }
}