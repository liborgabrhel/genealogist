import { css, type Handle } from "remix/component"

import { type LifeEvent } from "../../data/person-lives.server.ts"
import { type PersonProfile } from "../../data/person-profile.server.ts"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { PersonState } from "../../ui/person-state/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { describeDate } from "../../utils/describe-date.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { MissingFact } from "./missing-fact.tsx"

type Props = {
  /** The form of the person, where what is missing is filled in. */
  formHref: string
  profile: PersonProfile
}

const headStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  padding: "20px var(--space-6) 22px",
  borderBottom: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-surface)",
  overflowWrap: "anywhere",
  "@media (width < 48rem)": { padding: "var(--space-4)" },
  "& p": { margin: "2px 0 0", color: "var(--text-secondary)" },
})

const lifeStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-2) var(--space-6)",
  "& > dl": {
    display: "flex",
    flexWrap: "wrap",
    gap: "6px var(--space-6)",
    minWidth: 0,
    margin: 0,
    fontVariantNumeric: "tabular-nums",
  },
  "& > dl > div": { display: "flex", gap: "var(--space-2)", minWidth: 0 },
  "& dt": { flex: "none", color: "var(--text-muted)" },
  "& dd": { minWidth: 0, margin: 0 },
  // Below each other, so what is pressed for one does not reach over the other.
  "@media (width < 48rem)": {
    "& > dl": { flexDirection: "column", gap: "10px" },
    "& dt": { minWidth: "64px" },
    "& dd > a": { paddingBlock: "7px" },
  },
})

/** Who the person is and the two ends of their life (13d). */
export function PersonHead(handle: Handle<Props>) {
  return () => {
    const { formHref, profile } = handle.props
    const { life, person, roles } = profile
    const { birth_last_name, first_name, gender, id, last_name } = person
    const role = roles.get(id)
    return (
      <div mix={headStyle}>
        <div>
          <PageTitle size="record">
            {writePersonName(first_name, last_name)}
          </PageTitle>
          {first_name === null && (
            <p>
              {role ?? (
                <MissingFact href={formHref} outcome="doplnit křestní jméno">
                  křestní jméno neuvedeno
                </MissingFact>
              )}
            </p>
          )}
          {birth_last_name !== null && (
            <p>
              <span aria-hidden="true">roz.</span>
              <span mix={hiddenTextStyle}>rodné příjmení</span>{" "}
              {birth_last_name}
            </p>
          )}
        </div>
        <div mix={lifeStyle}>
          <PersonState gender={gender} hasAge state={life.state} />
          <dl>
            <div>
              <dt>Narození</dt>
              <dd>{renderLifeEvent(life.birth, "narození", formHref)}</dd>
            </div>
            {life.state.kind === "deceased" && (
              <div>
                <dt>Úmrtí</dt>
                <dd>{renderLifeEvent(life.death, "úmrtí", formHref)}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    )
  }
}

/** An event that is not in the archive is one gap, one without a date and a place has two. */
function renderLifeEvent(
  event: LifeEvent | null,
  name: "narození" | "úmrtí",
  formHref: string
) {
  if (event === null) {
    return (
      <MissingFact href={formHref} outcome={`doplnit ${name}`}>
        neuvedeno
      </MissingFact>
    )
  }
  const { doubt, spoken, text } = describeDate(event.date)
  const date = doubt === undefined ? text : `${text} ${doubt}`
  const { end, start } = event.date
  return (
    <>
      {start.precision === "unknown" || end?.precision === "unknown" ? (
        <MissingFact
          href={formHref}
          isDate
          outcome={`doplnit datum ${name}`}
          spoken={spoken}
        >
          {date}
        </MissingFact>
      ) : (
        date
      )}
      {" · "}
      {event.place ?? (
        <MissingFact href={formHref} outcome={`doplnit místo ${name}`}>
          místo neuvedeno
        </MissingFact>
      )}
    </>
  )
}