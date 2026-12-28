import { css, type Handle, on, ref } from "remix/component"

import { writeCount, writeNumber } from "../../../utils/public/count-text.ts"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import {
  chosenStyle,
  listboxStyle,
  listStyle,
  menuStyle,
  noticeStyle,
  offerStyle,
  OPTION,
} from "../field-menu-style.ts"
import { IconCheck } from "../icon-check/component.tsx"
import { IconPlus } from "../icon-plus/component.tsx"
import { PersonDetails } from "../person-details/component.tsx"
import { MENU_LENGTH } from "./picker-state.ts"

type Props = {
  active: number | undefined
  chosen: string[]
  /** Who is in another place of the form, and leaves it when chosen here. */
  elsewhere: { ids: string[]; note: string }[]
  /** Everybody the search finds; `undefined` when the menu is closed. */
  found: PersonChoice[] | undefined
  /** The id of the listbox, which starts those of its options. */
  id: string
  /** The last option writes down somebody new under the typed name (14p). */
  isNewOffered: boolean
  isSingle: boolean
  onAdd: () => void
  onChoose: (person: PersonChoice) => void
  onNode: (node: HTMLElement) => void
  /** Why somebody the search would find is not here. */
  omission: string | undefined
  search: string
}

const optionStyle = css({
  ...OPTION,
  alignItems: "flex-start",
  gap: "10px",
  padding: "6px var(--space-2)",
  "@media (width < 48rem)": { minHeight: "56px" },
})

const footerStyle = css({
  flex: "none",
  padding: "var(--space-2) 13px",
  borderTop: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-canvas)",
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
})

/** Who can be chosen, in a layer under the field (12c). It keeps the focus where it is. */
export function PersonsMenu(handle: Handle<Props>) {
  return () => {
    const { active, chosen, elsewhere, found = [] } = handle.props
    const { id, isNewOffered, isSingle, omission, search } = handle.props
    const { onAdd, onChoose } = handle.props
    const isNobodyFound = handle.props.found?.length === 0
    const shown = found.slice(0, MENU_LENGTH)
    return (
      <div
        mix={[
          menuStyle,
          ref((node) => handle.props.onNode(node as HTMLElement)),
          // The field would lose the focus, and the menu closes with it.
          on("mousedown", (event) => event.preventDefault()),
        ]}
        popover="manual"
      >
        {isNobodyFound && (
          <div mix={noticeStyle}>
            <strong>Pro „{search.trim()}“ se nikdo nenašel</strong>
            <span>{omission ?? SEARCH_ADVICE}</span>
          </div>
        )}
        <div
          aria-label="Nabídka osob"
          aria-multiselectable={isSingle ? undefined : true}
          id={id}
          mix={listboxStyle}
          role="listbox"
        >
          <div
            mix={listStyle}
            role="presentation"
            // Chromium would stop at it with Tab, because it scrolls.
            tabIndex={-1}
          >
            {shown.map((person, index) => {
              const isChosen = chosen.includes(person.id)
              const other = elsewhere.find(({ ids }) => ids.includes(person.id))
              return (
                <div
                  key={person.id}
                  aria-selected={isChosen}
                  data-is-active={index === active ? "" : undefined}
                  id={`${id}-${index}`}
                  mix={[optionStyle, on("click", () => onChoose(person))]}
                  role="option"
                >
                  <PersonDetails person={person} />
                  {isChosen && (
                    <span mix={chosenStyle}>
                      <IconCheck size={14} />
                      vybráno
                    </span>
                  )}
                  {!isChosen && other !== undefined && (
                    <span mix={chosenStyle}>{other.note}</span>
                  )}
                </div>
              )
            })}
          </div>
          {isNewOffered && (
            <div mix={offerStyle} role="presentation">
              <div
                aria-selected={false}
                data-is-active={shown.length === active ? "" : undefined}
                id={`${id}-${shown.length}`}
                mix={on("click", () => onAdd())}
                role="option"
              >
                <IconPlus />
                <span>Přidat osobu „{search.trim()}“</span>
              </div>
            </div>
          )}
        </div>
        {found.length > 0 &&
          (found.length > MENU_LENGTH || omission !== undefined) && (
            <div mix={footerStyle}>
              {found.length > MENU_LENGTH && (
                <div>
                  Prvních {MENU_LENGTH} z {writeNumber(found.length)} osob. Zkus
                  napsat delší část jména.
                </div>
              )}
              {omission}
            </div>
          )}
      </div>
    )
  }
}

const SEARCH_ADVICE =
  "Hledá se v křestním jméně, příjmení i rodném příjmení. Zkus jiné slovo nebo jen část jména."

/** What the search found, for a screen reader, whose focus stays in the field. */
export function speakFound(
  search: string,
  count: number,
  omission: string | undefined
): string {
  if (count === 0) {
    return `Pro „${search.trim()}“ se nikdo nenašel. ${omission ?? SEARCH_ADVICE}`
  }
  const verb = count === 1 ? "Nalezena" : count < 5 ? "Nalezeny" : "Nalezeno"
  const found = `${verb} ${writeCount(count, ["osoba", "osoby", "osob"])}`
  const details = [
    count > MENU_LENGTH ? `V nabídce je prvních ${MENU_LENGTH}.` : undefined,
    omission,
  ].filter((sentence) => sentence !== undefined)
  return details.length === 0 ? found : `${found}. ${details.join(" ")}`
}