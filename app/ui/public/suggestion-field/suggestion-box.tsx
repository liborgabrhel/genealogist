import { css, type Handle, on, ref } from "remix/component"

import { boxInputStyle, boxStyle } from "../field-box-style.ts"
import { fieldAttributes } from "../field-control.ts"
import { Field } from "../field/component.tsx"
import { IconChevronDown } from "../icon-chevron-down/component.tsx"

type Props = {
  /** The id of the marked option. */
  activeId: string | undefined
  defaultValue: string
  isFocused: boolean
  isOpen: boolean
  /** The values as the browser offers them, until the menu can. */
  listId: string | undefined
  menuId: string
  name: string
  onInput: () => void
  onKey: (event: KeyboardEvent) => void
  onLeave: () => void
  onNode: (input: HTMLInputElement) => void
  /** The field was pressed, or its arrow. */
  onPress: () => void
}

const arrowStyle = css({
  display: "inline-flex",
  flex: "none",
  alignItems: "center",
  justifyContent: "center",
  width: "36px",
  height: "40px",
  padding: 0,
  border: 0,
  backgroundColor: "transparent",
  color: "var(--text-muted)",
  cursor: "pointer",
  "&:hover": { color: "var(--text-primary)" },
  "@media (scripting: none)": { display: "none" },
  "@media (width < 48rem)": { width: "44px", height: "42px" },
})

/** The text that is the value, with an arrow that says there is a menu (02m). */
export function SuggestionBox(handle: Handle<Props>) {
  return () => {
    const { activeId, defaultValue, isFocused, isOpen, listId, menuId, name } =
      handle.props
    return (
      <div mix={boxStyle}>
        <input
          {...fieldAttributes(handle.context.get(Field))}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          aria-controls={menuId}
          aria-expanded={isOpen}
          autocomplete="off"
          autofocus={isFocused}
          defaultValue={defaultValue}
          list={listId}
          mix={[
            boxInputStyle,
            ref((node) => handle.props.onNode(node as HTMLInputElement)),
            on("input", () => handle.props.onInput()),
            on("keydown", (event) => handle.props.onKey(event)),
            on("click", () => handle.props.onPress()),
            on("blur", () => handle.props.onLeave()),
          ]}
          name={name}
          role="combobox"
          type="text"
        />
        <button
          aria-label="Zobrazit nabídku"
          mix={[
            arrowStyle,
            // The field would lose the focus, and the menu closes with it.
            on("mousedown", (event) => event.preventDefault()),
            on("click", () => handle.props.onPress()),
          ]}
          // The keyboard has an arrow key for the same.
          tabIndex={-1}
          type="button"
        >
          <IconChevronDown />
        </button>
      </div>
    )
  }
}