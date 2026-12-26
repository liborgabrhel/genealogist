import { css, type Handle, type RemixNode } from "remix/component"

import { FormNoticeTitle } from "../../ui/form-notice-title/component.tsx"
import { FormNotice } from "../../ui/form-notice/component.tsx"
import { Button } from "../../ui/public/button/component.tsx"
import { hiddenTextStyle } from "../../ui/public/hidden-text-style.ts"
import { type PersonChoice } from "../../utils/public/person-choice.ts"
import { writePersonName } from "../../utils/public/person-name.ts"
import { NAMESAKE_OF } from "./relationship-form.ts"
import { writeCircle } from "./relationship-sentences.ts"

type Props = {
  /** An `<a>` to where the relationships of the line can be corrected. */
  children?: RemixNode
  /** The relationship is in the archive as something else, and who the other person is stays. */
  isChange?: boolean
  /** Everybody on the line from the ancestor down, each a child of the one before. */
  line: PersonChoice[]
  /** Whose relationship it is. */
  person: PersonChoice
  /** The other person. */
  relativeId: string
  /** What the relative was to become. */
  type: "parent" | "child"
}

const WORDS = { male: "syn", female: "dcera", unstated: "dítě" }

const lineStyle = css({
  margin: 0,
  padding: 0,
  listStyle: "none",
  "& > li": {
    position: "relative",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: "0 var(--space-2)",
    paddingLeft: "20px",
    lineHeight: "24px",
  },
  "& > li::before": {
    content: '""',
    position: "absolute",
    top: "8px",
    left: 0,
    width: "9px",
    height: "9px",
    borderRadius: "var(--radius-round)",
    backgroundColor: "currentColor",
  },
  "& > li:not(:last-child)::after": {
    content: '""',
    position: "absolute",
    top: "17px",
    bottom: "-8px",
    left: "4px",
    width: "1px",
    backgroundColor: "currentColor",
  },
  "& strong": { color: "var(--text-primary)", font: "var(--type-name)" },
  "& [data-is-years]": {
    color: "var(--text-secondary)",
    fontVariantNumeric: "tabular-nums",
  },
  "& [data-is-chosen]": {
    padding: "0 var(--space-2)",
    border: "1px solid currentColor",
    borderRadius: "var(--radius-round)",
    font: "var(--type-button-small)",
  },
})

/** Why nobody can become a parent of their own ancestor, with the line that says so (14d). */
export function RelationshipCircle(handle: Handle<Props>) {
  return () => {
    const { children, isChange = false, line, person } = handle.props
    const { relativeId, type } = handle.props
    const relative = line.find(({ id }) => id === relativeId)
    return (
      <FormNotice tone="danger">
        <FormNoticeTitle>
          {isChange ? "Změna se neuložila." : "Vztah se neuložil."} Někdo by byl
          sám sobě předkem.
        </FormNoticeTitle>
        {relative !== undefined && (
          <p>
            {writeCircle({
              personName: writePersonName(person.firstName, person.lastName),
              relative: {
                gender: relative.gender,
                name: writePersonName(relative.firstName, relative.lastName),
              },
              type,
            })}
          </p>
        )}
        {/* Safari takes a list without marks for no list. */}
        <ol mix={lineStyle} role="list">
          {line.map(({ firstName, gender, id, lastName, years }, index) => (
            <li key={id}>
              <strong>{writePersonName(firstName, lastName)}</strong>
              <span data-is-years="">
                <span aria-hidden="true">{years.text}</span>
                <span mix={hiddenTextStyle}>{years.spoken}</span>
              </span>
              {index > 0 && <span>{WORDS[gender ?? "unstated"]}</span>}
              {id === relativeId && !isChange && (
                <span data-is-chosen="">vybraná osoba</span>
              )}
            </li>
          ))}
        </ol>
        <p>
          {isChange
            ? "Zkontroluj, jestli tyhle vztahy sedí. Pokud najdeš chybu v zapsaném vztahu, nejdřív ho oprav v přehledu vztahů."
            : "Zkontroluj, jestli nejde o jmenovce a jestli tyhle vztahy sedí. Vyber jinou osobu, nebo přidej novou."}
        </p>
        {relative !== undefined && !isChange && (
          <div>
            {/* Nobody is chosen now, which must not stop the form on the way to somebody new. */}
            <Button
              formNoValidate
              name={NAMESAKE_OF}
              type="submit"
              value={relative.id}
            >
              {relative.firstName === null
                ? `Přidat jinou osobu s příjmením ${relative.lastName}`
                : `Přidat jinou osobu jménem ${writePersonName(relative.firstName, relative.lastName)}`}
            </Button>
          </div>
        )}
        {children && <div>{children}</div>}
      </FormNotice>
    )
  }
}