import { css, type Handle, type RemixNode } from "remix/component"

type Props = {
  /** What is said about the answers, and for others a second element. */
  children: RemixNode
  /** Selects the form, `:has(…)`, for as long as it holds the answers the first element is about. */
  validFor: string
}

const wordingStyle = {
  display: "grid",
  "& > *": { gridArea: "1 / 1" },
  "& > :nth-child(2)": { visibility: "hidden" },
}

/**
 * Words about the answers a form came back with, which others take the place of once it holds
 * different ones (14k). Both keep their room, so nothing moves, and it needs no script.
 */
export function AnswerWording(handle: Handle<Props>) {
  const style = css({
    ...wordingStyle,
    [`form:not(${handle.props.validFor}) &`]: {
      "& > :first-child": { visibility: "hidden" },
      // Not `visible`, which would show it in a button that waits and hides its label.
      "& > :nth-child(2)": { visibility: "inherit" },
    },
  })

  return () => <span mix={style}>{handle.props.children}</span>
}