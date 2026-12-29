import { css, type Handle, type RemixNode } from "remix/component"

import { FormSurface } from "../form-surface/component.tsx"
import { hiddenTextStyle } from "../public/hidden-text-style.ts"

/** Where the form starts, for a link of the page to it. A page has one. */
export const FORM_BESIDE_ID = "page-form"

type Props = {
  /** `DialogHeader`, then a `DialogForm` of a `DialogBody` and a `DialogFooter`, then its guard. */
  children: RemixNode
  /** The same page without the form. */
  closeHref: string
}

/*
 * Beside the page it stands under the header of the page and scrolls by itself, because the page is many
 * times longer. Over the page only the page scrolls, and in a low window there is no room for what stands
 * (15w). Its parts read `data-form-beside`.
 */
const formStyle = css({
  minWidth: 0,
  borderBottom: "1px solid var(--border-strong)",
  backgroundColor: "var(--bg-surface-raised)",
  "@container (width >= 880px)": {
    gridArea: "1 / 2",
    alignSelf: "start",
    minHeight: "calc(100dvh - 65px)",
    borderBottom: 0,
    borderLeft: "1px solid var(--border-default)",
    "@media (height >= 480px)": {
      position: "sticky",
      top: "65px",
      display: "grid",
      gridTemplateColumns: "minmax(0, 1fr)",
      gridTemplateRows: "auto 1fr",
      height: "calc(100dvh - 65px)",
      // What gets the focus is not left under the header, nor under the footer.
      scrollPaddingBlock: "90px",
      overflowY: "auto",
      overscrollBehavior: "contain",
    },
  },
})

/**
 * A form that stands beside what the page shows, which can be used at the same time, or over it where there
 * is no room (15w). It is a part of a `PageWithForm`, with the same parts as a `Dialog`.
 */
export function FormBeside(handle: Handle<Props>) {
  const titleId = `form-beside-title-${handle.id}`

  return () => (
    <section
      aria-labelledby={titleId}
      data-form-beside=""
      data-rmx-key={FORM_BESIDE_ID}
      mix={formStyle}
    >
      {/* Takes the focus for the form, which the guard hands on to the field the writing starts in. */}
      <span id={FORM_BESIDE_ID} mix={hiddenTextStyle} tabIndex={-1} />
      <FormSurface closeHref={handle.props.closeHref} titleId={titleId}>
        {handle.props.children}
      </FormSurface>
    </section>
  )
}