import { type Handle, type RemixNode } from "remix/component"

import { type EventPerson } from "../../data/person-events.server.ts"
import { FoldedText } from "../../ui/folded-text/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { IconChevronDown } from "../../ui/public/icon-chevron-down/component.tsx"
import { writeCount } from "../../utils/public/count-text.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { DEFAULT_VIEW, hrefToPerson } from "../persons/persons-view.ts"

type Props = {
  /** What they are to the event. */
  label: string
  people: EventPerson[]
}

const SHOWN_NAMES = 3

/** The persons of an event in one role, those past the third folded; nothing when there are none (15q). */
export function EventPeople(handle: Handle<Props>) {
  return () => {
    const { label, people } = handle.props
    if (people.length === 0) return null
    const others = people.slice(SHOWN_NAMES)
    return (
      <>
        <p data-is-detail="">
          <span data-is-label="">{label}:</span>{" "}
          {renderNames(people.slice(0, SHOWN_NAMES))}
        </p>
        {others.length > 0 && (
          <FoldedText>
            <summary>
              a {writeCount(others.length, ["další", "další", "dalších"])}
              <span mix={hiddenTextStyle}>{writeNoun(others.length)}</span>
              <IconChevronDown size={14} />
            </summary>
            <p data-is-detail="">{renderNames(others)}</p>
          </FoldedText>
        )}
      </>
    )
  }
}

const writeNoun = (count: number) =>
  count === 1 ? " osoba" : count <= 4 ? " osoby" : " osob"

/** The names in a sentence, each a link to the page of the person. */
export function renderNames(people: EventPerson[]): RemixNode {
  return people.map(({ first_name, id, last_name, role }, index) => (
    <>
      {index > 0 && ", "}
      <a href={hrefToPerson(id, DEFAULT_VIEW)}>
        {writePersonName(first_name, last_name, role ?? undefined)}
      </a>
    </>
  ))
}