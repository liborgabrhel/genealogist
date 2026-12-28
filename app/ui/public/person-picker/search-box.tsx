import { type Handle, on, ref } from "remix/component"

import { boxInputStyle, boxStyle } from "../field-box-style.ts"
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
      <label data-needs-script="" mix={boxStyle}>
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
            boxInputStyle,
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