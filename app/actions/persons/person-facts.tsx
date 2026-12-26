import { css, type Handle } from "remix/component"

import { type PersonProfile } from "../../data/person-profile.server.ts"
import { RecordCard } from "../../ui/record-card/component.tsx"
import { MissingFact } from "./missing-fact.tsx"

type Props = {
  /** The form of the person, where what is missing is filled in. */
  formHref: string
  profile: PersonProfile
}

const factsStyle = css({
  display: "grid",
  gridTemplateColumns: "124px minmax(0, 1fr)",
  alignItems: "baseline",
  gap: "var(--space-2) var(--space-3)",
  margin: 0,
  "& > dt": { color: "var(--text-muted)", font: "var(--type-hint)" },
  "& > dd": { minWidth: 0, margin: 0, overflowWrap: "anywhere" },
})

const GENDER_NAMES = { male: "Muž", female: "Žena" }

/**
 * The small facts of a person (13c). A row is only for what the archive has; what it does not is told
 * at once in the last one. The form cannot write a profession, so nothing is said of a missing one.
 */
export function PersonFacts(handle: Handle<Props>) {
  return () => {
    const { formHref, profile } = handle.props
    const { person, professions } = profile
    const { ethnicity, gender, nationality, note } = person
    const rows = [
      { label: "Pohlaví", value: gender && GENDER_NAMES[gender] },
      { label: "Profese", value: professions.join(", ") },
      { label: "Národnost", value: nationality },
      { label: "Etnická příslušnost", value: ethnicity },
      { label: "Vyznání", value: person.religious_affiliation },
    ]
    const missing = [...rows, { label: "Poznámka", value: note }]
      .filter(({ value }) => value === null)
      .map(({ label }) => label.toLowerCase())

    return (
      <RecordCard title="Údaje">
        <dl mix={factsStyle}>
          {rows.map(
            ({ label, value }) =>
              value && (
                <>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </>
              )
          )}
          {missing.length > 0 && (
            <>
              <dt>Neuvedeno</dt>
              <dd>
                <MissingFact href={formHref} outcome="doplnit údaje">
                  {missing.join(", ")}
                </MissingFact>
              </dd>
            </>
          )}
        </dl>
      </RecordCard>
    )
  }
}