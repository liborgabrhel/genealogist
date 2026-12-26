import { css, type Handle } from "remix/component"

import { type Gender } from "../../data/genders.ts"
import { type PersonLife } from "../../data/person-lives.server.ts"

type Props = {
  gender: Gender | null
  /** Says how old they died, where the years do not stand beside it (13d). */
  hasAge?: boolean
  state: PersonLife["state"]
}

/** With a sex nobody stated the word goes with _osoba_, so it says nothing about it. */
const DECEASED = {
  male: "Zemřelý",
  female: "Zemřelá",
  unstated: "Zemřelá osoba",
}

const labelStyle = css({
  "--state-fill": "var(--bg-subtle)",
  "--state-text": "var(--text-secondary)",
  "--state-dot": "var(--g-deceased)",
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  gap: "6px",
  padding: "3px 10px",
  borderRadius: "var(--radius-round)",
  backgroundColor: "var(--state-fill)",
  color: "var(--state-text)",
  font: "var(--type-button-small)",
  whiteSpace: "nowrap",
  "&::before": {
    content: '""',
    width: "6px",
    height: "6px",
    borderRadius: "var(--radius-round)",
    backgroundColor: "var(--state-dot)",
  },
  '&[data-state="living"]': {
    "--state-fill": "var(--success-subtle)",
    "--state-text": "var(--success-text)",
    "--state-dot": "var(--success)",
  },
  '&[data-state="undated"]': {
    "--state-fill": "var(--warning-subtle)",
    "--state-text": "var(--warning-text)",
    "&::before": { display: "none" },
  },
})

/**
 * Whether a person lives, always in a word (00c, 02d). _Datum neznámé_ is a deceased one whose year
 * of birth or death is not known.
 */
export function PersonState(handle: Handle<Props>) {
  return () => {
    const { gender, hasAge, state } = handle.props
    const isUndated = state.kind === "deceased" && state.isUndated
    return (
      <span data-state={isUndated ? "undated" : state.kind} mix={labelStyle}>
        {state.kind === "living"
          ? "Žijící"
          : isUndated
            ? "Datum neznámé"
            : DECEASED[gender ?? "unstated"]}
        {hasAge && !isUndated && state.kind === "deceased" && state.age
          ? ` · ${state.age}`
          : ""}
      </span>
    )
  }
}