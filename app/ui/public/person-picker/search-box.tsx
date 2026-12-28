import { css, type Handle, on, ref } from "remix/component"

import { fieldAttributes } from "../field-control.ts"
import { Field } from "../field/component.tsx"
import { IconSearch } from "../icon-search/component.tsx"

type Props = {
  /** The id of the marked option. */
  activeId: string | undefined
  isFirstQuestion: boolean
  /** What is typed can become a name, so a phone offers its capitals. */
  isNewOffered: boolean
  isOpen: boolean
  menuId: string
  onInput: () => void
  onKey: (event: KeyboardEvent) => void
  onLeave: () => void
  onNode: (input: HTMLInputElement) => void
  onPress: () => void
  onRefuse: (event: Event) => void
  placeholder: string
}

/* Looks as a control of a form with the magnifier of a search (02c). A press on that goes to the field. */
const boxStyle = css({
  anchorName: "--person-picker-field",
  display: "flex",
  alignItems: "center",
  gap: "10px",
  minWidth: 0,
  minHeight: "42px",
  paddingLeft: "10px",
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-field)",
  backgroundColor: "var(--bg-surface-raised)",
  color: "var(--text-primary)",
  cursor: "text",
  // The room `placeMenu()` asks for, and what it keeps from the field and the edge.
  scrollMarginBottom: "calc(196px + var(--covered, 0px))",
  "@media (scripting: none)": { display: "none" },
  "@media (width < 48rem)": {
    gap: "14px",
    minHeight: "44px",
    paddingLeft: "14px",
  },
  "& > svg": { flex: "none", color: "var(--text-muted)" },
  "&:has([aria-invalid])": {
    borderColor: "var(--danger)",
    backgroundColor: "var(--danger-tint)",
  },
  "&:has(:focus-visible)": {
    borderColor: "var(--focus-ring)",
    boxShadow: "0 0 0 3px var(--focus-halo)",
    // Drawn only in forced colours, which leave out the shadow.
    outline: "2px solid transparent",
  },
})

const inputStyle = css({
  flex: 1,
  minWidth: 0,
  height: "40px",
  margin: 0,
  padding: "0 10px 0 0",
  border: 0,
  backgroundColor: "transparent",
  color: "inherit",
  font: "var(--type-body)",
  textOverflow: "ellipsis",
  "&::placeholder": { color: "var(--text-muted)", opacity: 1 },
  "&:focus-visible": { outline: "none" },
  "@media (width < 48rem)": { height: "42px" },
  // Safari on iOS zooms the page to a control with a smaller type.
  "@media (pointer: coarse)": { fontSize: "1rem" },
})

/** Where a person is searched for. What is written here is never sent, so it has no name. */
export function SearchBox(handle: Handle<Props>) {
  return () => {
    const { activeId, isFirstQuestion, isNewOffered } = handle.props
    const { isOpen, menuId, placeholder } = handle.props
    // Empty after each choice, so whether somebody is chosen it cannot say by itself.
    const { required, ...attributes } = fieldAttributes(
      handle.context.get(Field)
    )
    return (
      <label mix={boxStyle}>
        <IconSearch />
        <input
          {...attributes}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          aria-controls={menuId}
          aria-expanded={isOpen}
          aria-required={required || undefined}
          autocapitalize={isNewOffered ? "words" : "off"}
          autocomplete="off"
          data-first-question={isFirstQuestion ? "" : undefined}
          mix={[
            inputStyle,
            ref((node) => handle.props.onNode(node as HTMLInputElement)),
            on("input", () => handle.props.onInput()),
            on("keydown", (event) => handle.props.onKey(event)),
            on("click", () => handle.props.onPress()),
            on("blur", () => handle.props.onLeave()),
            on("invalid", (event) => handle.props.onRefuse(event)),
          ]}
          placeholder={placeholder}
          role="combobox"
          spellCheck={false}
          type="text"
        />
      </label>
    )
  }
}