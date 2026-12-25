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

/**
 * The text of a search, for its `SearchField`. A page that changes in place leaves in a field what
 * was typed there, so after a link that gave the search up, or a step back, the list would be of
 * another search than the field says. This writes the address into it, unless somebody types on.
 */
export const SearchInput = clientEntry(
  import.meta.url,
  function SearchInput(handle: Handle<Props>) {
    function follow(input: HTMLInputElement, signal: AbortSignal) {
      let isTypedSince = false
      input.addEventListener(
        "input",
        () => {
          isTypedSince = true
        },
        { signal }
      )
      window.addEventListener(
        "rmx:navigation",
        async (event) => {
          const { element, finished } = event as NavigationEvent
          const { form } = input
          // The link that gives the search up is gone with it, and the focus would be too.
          const isGivenUp =
            element !== form && element?.closest("form") === form
          isTypedSince = false
          try {
            if ((await finished).aborted) return
          } catch {
            // The page says what went wrong, and the list stays as it was.
            return
          }
          if (signal.aborted || isTypedSince) return
          input.value = handle.props.search
          if (isGivenUp) input.focus()
        },
        { signal }
      )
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