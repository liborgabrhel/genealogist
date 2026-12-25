import { css, type Handle, type RemixNode } from "remix/component"

import { FormNotice } from "../form-notice/component.tsx"

const titleStyle = css({
  margin: 0,
  color: "var(--notice-title)",
  font: "var(--type-button)",
})

/** What a `FormNotice` starts with, and what a screen reader calls it. */
export function FormNoticeTitle(handle: Handle<{ children: RemixNode }>) {
  return () => (
    <h3 id={handle.context.get(FormNotice).titleId} mix={titleStyle}>
      {handle.props.children}
    </h3>
  )
}