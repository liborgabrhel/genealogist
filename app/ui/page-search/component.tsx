import { css, type Handle, type RemixNode } from "remix/component"

const searchStyle = css({
  flex: "1 1 180px",
  maxWidth: "320px",
  marginLeft: "auto",
  // Under the title and the actions, which the keyboard still reaches after it (12n).
  "@media (width < 48rem)": {
    order: 1,
    flexBasis: "100%",
    maxWidth: "none",
    marginLeft: 0,
  },
})

/** Where the `SearchField` of a page stands in its header, between the title and the actions. */
export function PageSearch(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <div data-page-search="" mix={searchStyle}>
      {handle.props.children}
    </div>
  )
}