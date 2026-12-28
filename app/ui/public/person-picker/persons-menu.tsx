import { css, type Handle, on, ref } from "remix/component"

import { writeCount, writeNumber } from "../../../utils/public/count-text.ts"
import { type PersonChoice } from "../../../utils/public/person-choice.ts"
import { IconCheck } from "../icon-check/component.tsx"
import { IconPlus } from "../icon-plus/component.tsx"
import { PersonDetails } from "./person-details.tsx"
import { MENU_LENGTH } from "./picker-state.ts"

type Props = {
  active: number | undefined
  chosen: string[]
  /** Who is chosen in the other field of the form, and leaves it when chosen here. */
  chosenElsewhere: string[]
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

/*
 * In the top layer, because the surface of a dialog would cut it off (12u). It hangs from the field, whose
 * name `component.tsx` keeps inside one picker, and ends short of the edge of the window or of what
 * covers it, `--covered` high.
 */
const menuStyle = css({
  "&:popover-open": { display: "flex" },
  flexDirection: "column",
  maxHeight: "328px",
  padding: 0,
  border: "1px solid var(--border-strong)",
  borderRadius: "var(--radius-row)",
  backgroundColor: "var(--bg-surface-raised)",
  boxShadow: "var(--elev-3)",
  color: "var(--text-primary)",
  overflow: "hidden",
  // Without it the menu would lie in the corner of the window.
  "@supports (position-area: bottom)": {
    inset: "auto",
    positionAnchor: "--person-picker-field",
    positionArea: "bottom",
    width: "anchor-size(width)",
    maxHeight: "min(328px, 100% - 16px - var(--covered, 0px))",
    margin: "4px 0 0",
    '&[data-side="above"]': {
      positionArea: "top",
      maxHeight: "min(328px, 100% - 16px)",
      margin: "0 0 4px",
    },
  },
})

const listboxStyle = css({
  display: "flex",
  flexDirection: "column",
  minHeight: 0,
})

/* Only the persons scroll, so the offer of a new one under them stays in sight. */
const listStyle = css({
  display: "flex",
  flexDirection: "column",
  minHeight: 0,
  padding: "5px",
  overflowY: "auto",
  overscrollBehavior: "contain",
  "&:empty": { display: "none" },
})

const optionStyle = css({
  display: "flex",
  flex: "none",
  alignItems: "flex-start",
  gap: "10px",
  minHeight: "44px",
  padding: "6px var(--space-2)",
  borderRadius: "var(--radius-field)",
  cursor: "pointer",
  "@media (width < 48rem)": { minHeight: "56px" },
  "&:hover": { backgroundColor: "var(--bg-inset)" },
  "&[data-is-active]": {
    outline: "2px solid var(--accent-solid)",
    outlineOffset: "-2px",
    backgroundColor: "var(--accent-subtle)",
  },
})

const chosenStyle = css({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  gap: "var(--space-1)",
  minHeight: "24px",
  color: "var(--accent-text)",
  font: "var(--type-button-small)",
})

const newPersonStyle = css({
  flex: "none",
  padding: "5px",
  borderTop: "1px solid var(--border-default)",
  "& > [role=option]": {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    minHeight: "44px",
    padding: "6px var(--space-2)",
    borderRadius: "var(--radius-field)",
    color: "var(--accent-hover)",
    cursor: "pointer",
    font: "var(--type-button)",
    overflowWrap: "anywhere",
    "& > svg": { flex: "none" },
    "& > span": { minWidth: 0 },
    "&:hover": { backgroundColor: "var(--bg-inset)" },
    "&[data-is-active]": {
      outline: "2px solid var(--accent-solid)",
      outlineOffset: "-2px",
      backgroundColor: "var(--accent-subtle)",
      color: "var(--accent-text)",
    },
  },
})

const footerStyle = css({
  flex: "none",
  padding: "var(--space-2) 13px",
  borderTop: "1px solid var(--border-default)",
  backgroundColor: "var(--bg-canvas)",
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
})

const noticeStyle = css({
  display: "grid",
  gap: "2px",
  padding: "var(--space-3) 13px",
  color: "var(--text-secondary)",
  font: "var(--type-hint)",
  overflowWrap: "anywhere",
  "& > strong": {
    color: "var(--text-primary)",
    font: "var(--type-button)",
  },
})

/** Who can be chosen, in a layer under the field (12c). It keeps the focus where it is. */
export function PersonsMenu(handle: Handle<Props>) {
  return () => {
    const { active, chosen, chosenElsewhere, found = [] } = handle.props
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
                  {!isChosen && chosenElsewhere.includes(person.id) && (
                    <span mix={chosenStyle}>v druhém poli</span>
                  )}
                </div>
              )
            })}
          </div>
          {isNewOffered && (
            <div mix={newPersonStyle} role="presentation">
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