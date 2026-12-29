import { css, type Handle, on, ref } from "remix/component"

import { Button } from "../button/component.tsx"

type Props = {
  /** What is asked, _Zavřít bez uložení?_. */
  heading: string
  /** What would not be saved, a whole sentence. */
  notice: string
  /** The changes are given up, and what was asked about can be done. */
  onDiscard: () => void
  /** The `<dialog>`, for `showModal()`, and the signal of its end. */
  onNode: (question: HTMLDialogElement, signal: AbortSignal) => void
}

const questionStyle = css({
  width: "min(460px, 100% - var(--space-8))",
  maxWidth: "none",
  padding: 0,
  border: "1px solid var(--border-default)",
  borderRadius: "var(--radius-dialog)",
  backgroundColor: "var(--bg-surface-raised)",
  boxShadow: "var(--elev-4)",
  color: "var(--text-primary)",
  overscrollBehavior: "contain",
  "&::backdrop": { backgroundColor: "var(--overlay)" },
  // It has no address, so it is not a page that fades (02f).
  "@media (prefers-reduced-motion: no-preference)": {
    "&, &::backdrop": {
      opacity: 0,
      transition:
        "opacity var(--motion-short) var(--ease-change), display var(--motion-short) allow-discrete, overlay var(--motion-short) allow-discrete",
    },
    "&[open], &[open]::backdrop": { opacity: 1 },
    "@starting-style": { "&[open], &[open]::backdrop": { opacity: 0 } },
  },
})

/* The whole of the question, so that a press on the `<dialog>` itself is one beside it. */
const contentStyle = css({
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr)",
  gap: "var(--space-3)",
  padding: "var(--space-6)",
  "& > h2": { font: "var(--type-question)" },
  "& > p": {
    margin: 0,
    color: "var(--text-secondary)",
    overflowWrap: "anywhere",
  },
})

const actionsStyle = css({
  display: "flex",
  flexWrap: "wrap",
  justifyContent: "space-between",
  gap: "var(--space-2)",
  paddingTop: "var(--space-1)",
})

/** The question before a form with a change is left (12h). An island draws it and opens it. */
export function LossQuestion(handle: Handle<Props>) {
  const titleId = `loss-question-${handle.id}`
  const noticeId = `${titleId}-notice`
  let question: HTMLDialogElement

  return () => (
    <dialog
      aria-describedby={noticeId}
      aria-labelledby={titleId}
      mix={[
        questionStyle,
        ref((node, signal) => {
          question = node as HTMLDialogElement
          handle.props.onNode(question, signal)
        }),
        on("click", (event) => {
          if (event.target === question) question.close()
        }),
      ]}
    >
      <div mix={contentStyle}>
        <h2 id={titleId}>{handle.props.heading}</h2>
        <p id={noticeId}>{handle.props.notice}</p>
        <div mix={actionsStyle}>
          <Button autofocus mix={on("click", () => question.close())}>
            Zpět do formuláře
          </Button>
          <Button
            mix={on("click", () => {
              question.close()
              handle.props.onDiscard()
            })}
            variant="failure"
          >
            Zahodit změny
          </Button>
        </div>
      </div>
    </dialog>
  )
}