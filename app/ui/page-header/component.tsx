import { css, type Handle, type RemixNode } from "remix/component"

const headerStyle = css({
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "var(--space-2) var(--space-4)",
  // A page without a button is as high as one with it, so the title stands still between them.
  // `scroll-padding-top` in `global.css` and the standing tree in `tree-page.tsx` follow this height.
  minHeight: "65px",
  padding: "var(--space-3) var(--space-6)",
  backgroundColor: "var(--bg-surface)",
  borderBottom: "1px solid var(--border-default)",
  "@media (width >= 48rem)": { position: "sticky", top: 0, zIndex: 2 },
  "@media (width < 48rem)": { paddingInline: "var(--space-4)" },
})

/** The bar over a page: its `PageTitle`, then its `PageSearch` and `PageActions` when it has them (12a). */
export function PageHeader(handle: Handle<{ children: RemixNode }>) {
  return () => <header mix={headerStyle}>{handle.props.children}</header>
}