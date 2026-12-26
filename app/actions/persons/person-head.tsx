import { css, type Handle } from "remix/component"

import { type PersonProfile } from "../../data/person-profile.server.ts"
import { PageTitle } from "../../ui/page-title/component.tsx"
import { PersonState } from "../../ui/person-state/component.tsx"
import { writePersonName } from "../../utils/public/person-name.ts"
import { LifeEventFact } from "./life-event-fact.tsx"
import { PersonSubtitle } from "./person-subtitle.tsx"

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
    const { life, person } = profile
    const { first_name, gender, last_name } = person
    return (
      <div mix={headStyle}>
        <div>
          <PageTitle size="record">
            {writePersonName(first_name, last_name)}
          </PageTitle>
          <PersonSubtitle formHref={formHref} profile={profile} />
        </div>
        <div mix={lifeStyle}>
          <PersonState gender={gender} hasAge state={life.state} />
          <dl>
            <div>
              <dt>Narození</dt>
              <dd>
                <LifeEventFact
                  event={life.birth}
                  formHref={formHref}
                  name="narození"
                />
              </dd>
            </div>
            {life.state.kind === "deceased" && (
              <div>
                <dt>Úmrtí</dt>
                <dd>
                  <LifeEventFact
                    event={life.death}
                    formHref={formHref}
                    name="úmrtí"
                  />
                </dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    )
  }
}