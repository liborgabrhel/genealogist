import {
  clientEntry,
  css,
  type Handle,
  type NavigationEvent,
  ref,
} from "remix/component"

type Props = {
  label: string
  name: string
  placeholder: string
  /** What the address says is searched for. */
  search: string
}

const inputStyle = css({
  appearance: "none",
  flex: 1,
  minWidth: 0,
  height: "38px",
  margin: 0,
  padding: "0 10px 0 0",
  border: 0,
  backgroundColor: "transparent",
  color: "inherit",
  font: "var(--type-body)",
  "&::placeholder": { color: "var(--text-muted)", opacity: 1 },
  // It would empty the field and leave the list as it was found.
  "&::-webkit-search-cancel-button": { display: "none" },
  "&:focus-visible": { outline: "none" },
  "@media (width < 48rem)": { height: "42px" },
  // Safari on iOS zooms the page to a control with a smaller type.
  "@media (pointer: coarse)": { fontSize: "1rem" },
})

/** How long after the last letter the list is searched. */
const PAUSE = 300

/**
 * Whether a search changes the page in place. Elsewhere it would load a whole page and take the
 * focus from the field after each pause in the typing, so there it waits for Enter.
 */
const canSearchWhileTyping = () =>
  typeof NavigateEvent !== "undefined" &&
  "sourceElement" in NavigateEvent.prototype

/**
 * The text of a search, for its `SearchField`. It is searched for by itself after a pause in the
 * typing, and at once when it is emptied.
 *
 * What is typed stays: the answer to the field's own search never writes into it. A page that
 * changes in place would leave it there after any other change too, a link that gives the search up
 * or a step back, so after those this writes what the address says. What is typed while such a page
 * is on its way is searched for once it is there. A link marked `data-gives-search-up` hands the focus
 * over to the field.
 */
export const SearchInput = clientEntry(
  import.meta.url,
  function SearchInput(handle: Handle<Props>) {
    function follow(input: HTMLInputElement, signal: AbortSignal) {
      let pause: ReturnType<typeof setTimeout> | undefined
      let latest: Promise<AbortSignal> | null = null
      let isOtherPageAwaited = false
      let isTypedSince = false

      const search = () => input.form?.requestSubmit()

      function searchAfterPause() {
        clearTimeout(pause)
        if (isOtherPageAwaited || !canSearchWhileTyping()) return
        if (input.value.trim() === "") search()
        else pause = setTimeout(search, PAUSE)
      }

      function type() {
        isTypedSince = true
        searchAfterPause()
      }

      async function followPage(event: Event) {
        const { element, finished } = event as NavigationEvent
        const isOwnSearch = element === input.form
        // The link that gives the search up is gone with it, and the focus would be too.
        const isGivenUp = element?.matches("[data-gives-search-up]") ?? false
        clearTimeout(pause)
        latest = finished
        isOtherPageAwaited = !isOwnSearch
        isTypedSince = false

        const isShown = await finished.then(
          ({ aborted }) => !aborted,
          // The page says what went wrong, and the list stays as it was.
          () => false
        )
        if (signal.aborted || latest !== finished) return
        isOtherPageAwaited = false
        if (isShown && isOwnSearch) showStart(input)
        if (isShown && isGivenUp) input.focus()
        if (isTypedSince && !isOwnSearch) searchAfterPause()
        else if (isShown && !isOwnSearch) input.value = handle.props.search
      }

      input.addEventListener("input", type, { signal })
      window.addEventListener("rmx:navigation", followPage, { signal })
      input.form?.addEventListener(
        "formdata",
        ({ formData }) => {
          // Nothing to search for is no parameter in the address.
          if (input.value.trim() === "") formData.delete(input.name)
        },
        { signal }
      )
      signal.addEventListener("abort", () => clearTimeout(pause), {
        once: true,
      })
    }

    return () => {
      const { label, name, placeholder, search } = handle.props
      return (
        <input
          aria-label={label}
          autocomplete="off"
          defaultValue={search}
          enterkeyhint="search"
          mix={[inputStyle, ref(follow)]}
          name={name}
          placeholder={placeholder}
          type="search"
        />
      )
    }
  }
)

/** The field stays in view over a scrolled list, whose start the found ones would be above. */
function showStart(input: HTMLInputElement) {
  const page = input.closest("main")
  if (page && page.getBoundingClientRect().top < 0) page.scrollIntoView()
}