import { type Handle } from "remix/component"

import { type LifeEvent } from "../../data/person-lives.server.ts"
import { describeDate } from "../../utils/describe-date.ts"
import { MissingFact } from "./missing-fact.tsx"

type Props = {
  event: LifeEvent | null
  /** The form of the person, where what is missing is filled in. */
  formHref: string
  name: "narození" | "úmrtí"
}

/**
 * When and where a person was born or died (13d). An event that is not in the archive is one gap, one
 * without a date and a place has two.
 */
export function LifeEventFact(handle: Handle<Props>) {
  return () => {
    const { event, formHref, name } = handle.props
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
}