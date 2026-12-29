import { css, type Handle, type RemixNode } from "remix/component"

const containerStyle = css({ containerType: "inline-size", minWidth: 0 })

const columnsStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  "@container (width >= 880px)": {
    "&:has(> [data-form-beside])": {
      gridTemplateColumns: "minmax(0, 1fr) 344px",
      "& > :not([data-form-beside])": { gridArea: "1 / 1" },
    },
  },
})

/**
 * A `PageBody` that a `FormBeside` can open next to. The form comes first, because in a narrow page it stands
 * over the body (15w), and the body is the same element with it and without it.
 */
export function PageWithForm(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <div mix={containerStyle}>
      <div mix={columnsStyle}>{handle.props.children}</div>
    </div>
  )
}