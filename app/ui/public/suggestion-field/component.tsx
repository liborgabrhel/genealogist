import { clientEntry, css, type Handle, on, ref } from "remix/component"

import {
  findLikelyMeant,
  findSame,
  findSuggestions,
  type Suggestion,
} from "../../../utils/public/suggestions.ts"
import { FieldLabel } from "../field-label/component.tsx"
import { Field } from "../field/component.tsx"
import { hiddenTextStyle } from "../hidden-text-style.ts"
import { moveActive } from "../move-active.ts"
import { placeMenu } from "../place-menu.ts"
import { speakFound, type SuggestionWords } from "./describe-suggestion.ts"
import { SuggestionBox } from "./suggestion-box.tsx"
import { type MenuContent, SuggestionsMenu } from "./suggestions-menu.tsx"

type Props = {
  defaultValue?: string
  /** Why the server refused the value, shown until it is another. */
  errors?: string[]
  hint?: string
  /** The dialog opens with the focus here. */
  isFocused?: boolean
  isRequired?: boolean
  label: string
  name: string
  /** What the archive has, the most used first. No two may differ only in case or accents. */
  values: Suggestion[]
  words: SuggestionWords
}

const fieldStyle = css({
  // Each menu hangs from its own field.
  anchorScope: "--menu-field",
  position: "relative",
  width: "100%",
})

/*
 * The place to press is 44 px high and the line stays low, so the fields under it do not move (02o). It ends at
 * the box above, where a press sets the caret and must not replace the text.
 */
const replaceStyle = css({
  position: "relative",
  margin: 0,
  padding: 0,
  border: 0,
  backgroundColor: "transparent",
  color: "var(--accent-hover)",
  cursor: "pointer",
  font: "inherit",
  fontWeight: 600,
  textAlign: "left",
  textDecoration: "underline",
  textUnderlineOffset: "3px",
  "&::before": {
    content: '""',
    position: "absolute",
    inset: "-4px -8px -20px",
  },
  "&:focus-visible": {
    outline: "3px solid var(--focus-ring)",
    outlineOffset: "1px",
  },
})

/**
 * A text for which the archive offers what it has already (02m). The text itself is the value, so a new
 * one is made by writing it. It warns of a likely typo and never stops one. Without a script the browser
 * offers the same values.
 */
export const SuggestionField = clientEntry(
  import.meta.url,
  function SuggestionField(handle: Handle<Props>) {
    const menuId = `suggestions-${handle.id}`
    let root: HTMLElement
    let input: HTMLInputElement
    let menu: HTMLElement

    let text = handle.props.defaultValue ?? ""
    /** The script has taken over, and the list of the browser is not needed. */
    let isReady = false
    let isOpen = false
    /** Somebody types, so the menu has what the text finds. Opened by a press it has everything. */
    let isSearching = false
    let active: number | undefined
    let announcement = ""
    /** The errors that another text has answered; the server's next ones are another array. */
    let settledErrors: string[] | undefined

    const hasText = () => text.trim() !== ""

    function readContent(): MenuContent {
      const { values } = handle.props
      const isFiltered = isSearching && hasText()
      const found = isFiltered ? findSuggestions(values, text) : values
      const isNothingFound = isFiltered && found.length === 0
      const rows = isNothingFound ? findLikelyMeant(values, text) : found
      return {
        isNothingFound,
        keptText:
          isFiltered && findSame(values, text) === undefined
            ? text.trim()
            : undefined,
        rows: rows.map((row) => ({
          ...row,
          isLikelyTypo: findLikelyMeant(values, row.name).length > 0,
        })),
      }
    }

    function open(isTyped: boolean) {
      isSearching = isTyped
      const { keptText, rows } = readContent()
      if (rows.length === 0 && keptText === undefined) {
        close()
        return
      }
      isOpen = true
      // Who types searches, and the first find is likely the answer. Who only looks has said nothing yet.
      if (isTyped) active = hasText() ? 0 : undefined
      else {
        const same = findSame(handle.props.values, text)
        const index = rows.findIndex(({ name }) => name === same?.name)
        active = index === -1 ? undefined : index
      }
    }

    function close() {
      isOpen = false
      active = undefined
    }

    function setText(next: string) {
      if (next !== text) settledErrors = handle.props.errors
      text = next
      if (input.value !== next) input.value = next
    }

    function take(value: string) {
      setText(value)
      announcement = ""
      close()
      void handle.update()
    }

    function type() {
      setText(input.value)
      // The runtime repeats what was typed before the script came, and the focus may be elsewhere by then.
      if (document.activeElement !== input) {
        leave()
        return
      }
      open(true)
      const { values, words } = handle.props
      announcement = hasText()
        ? speakFound(
            findSuggestions(values, text).length,
            findLikelyMeant(values, text),
            { hasValues: values.length > 0, notFound: words.notFound }
          )
        : ""
      void handle.update()
    }

    function toggle() {
      input.focus()
      if (isOpen) close()
      else open(false)
      void handle.update()
    }

    function press(event: KeyboardEvent) {
      // The key belongs to the letter that is being composed. Safari says so only by the code.
      if (event.isComposing || event.keyCode === 229) return
      const { key } = event
      if (key === "ArrowDown" || key === "ArrowUp") {
        event.preventDefault()
        if (isOpen) {
          const { keptText, rows } = readContent()
          active = moveActive(
            active,
            key === "ArrowDown" ? 1 : -1,
            rows.length + (keptText === undefined ? 0 : 1)
          )
        } else open(false)
      } else if (key === "Enter") {
        // It answers this field, and never sends a form somebody is still filling in.
        event.preventDefault()
        if (!isOpen) return
        const row =
          active === undefined ? undefined : readContent().rows[active]
        take(row?.name ?? text)
        return
      } else if (key === "Escape" && isOpen) {
        // The dialog around stays open.
        event.preventDefault()
        event.stopPropagation()
        close()
      } else return
      void handle.update()
    }

    function leave() {
      // Another window took the focus, and gives it back to the field.
      if (document.activeElement === input) return
      close()
      const { defaultValue = "", values } = handle.props
      // The same value written another way is not a new one, so it gets the form the archive has. What the
      // record came with stays: to pass through a field changes nothing.
      if (text !== defaultValue) setText(findSame(values, text)?.name ?? text)
      void handle.update()
    }

    function replace(name: string) {
      take(name)
      // The button leaves the page with the sentence it stands in.
      input.focus()
    }

    function syncMenu(signal: AbortSignal) {
      if (signal.aborted) return
      if (isOpen && !menu.matches(":popover-open")) {
        menu.dataset["side"] = placeMenu(root, input.parentElement!)
        menu.showPopover()
      }
      if (!isOpen && menu.matches(":popover-open")) menu.hidePopover()
      if (active !== undefined) {
        document
          .getElementById(`${menuId}-${active}`)
          ?.scrollIntoView({ block: "nearest" })
      }
    }

    handle.queueTask((signal) => {
      if (signal.aborted) return
      // A letter typed before the script came, or a step back in the history.
      text = input.value
      isReady = true
      void handle.update()
      // The keyboard of a phone comes out only after the menu, and takes a half of its room.
      window.visualViewport?.addEventListener(
        "resize",
        () => {
          if (isOpen)
            menu.dataset["side"] = placeMenu(root, input.parentElement!)
        },
        { signal: handle.signal }
      )
    })

    /** What there is to say of the text, in place of the hint. */
    function drawNote() {
      const { values, words } = handle.props
      if (!isReady || !hasText()) return undefined
      const [meant] = findLikelyMeant(values, text)
      if (meant !== undefined) {
        return {
          content: (
            <>
              Možný překlep.{" "}
              <button
                mix={[replaceStyle, on("click", () => replace(meant.name))]}
                type="button"
              >
                Použít „{meant.name}“
              </button>
            </>
          ),
          isDoubt: true,
        }
      }
      if (isOpen || findSame(values, text) !== undefined) return undefined
      return { content: words.newNote }
    }

    return () => {
      const {
        defaultValue = "",
        errors,
        hint,
        isFocused = false,
      } = handle.props
      const { isRequired, label, name, values, words } = handle.props
      const listId = `${menuId}-list`
      handle.queueTask(syncMenu)

      return (
        <div mix={[fieldStyle, ref((node) => (root = node))]}>
          <Field
            errors={errors === settledErrors ? undefined : errors}
            hint={hint}
            isRequired={isRequired}
            note={drawNote()}
          >
            <FieldLabel>{label}</FieldLabel>
            <SuggestionBox
              activeId={
                active === undefined ? undefined : `${menuId}-${active}`
              }
              defaultValue={defaultValue}
              isFocused={isFocused}
              isOpen={isOpen}
              listId={isReady ? undefined : listId}
              menuId={menuId}
              name={name}
              onInput={type}
              onKey={press}
              onLeave={leave}
              onNode={(node) => (input = node)}
              onPress={toggle}
            />
            {!isReady && (
              <datalist id={listId}>
                {values.map((value) => (
                  <option key={value.name} value={value.name} />
                ))}
              </datalist>
            )}
            <SuggestionsMenu
              active={active}
              chosen={findSame(values, text)}
              content={isOpen ? readContent() : undefined}
              hasValues={values.length > 0}
              id={menuId}
              onChoose={(value) => take(value.name)}
              onKeep={() => take(text)}
              onNode={(node) => (menu = node)}
              words={words}
            />
          </Field>
          <span mix={hiddenTextStyle} role="status">
            {announcement}
          </span>
        </div>
      )
    }
  }
)