import { css, type Handle, type RemixNode } from "remix/component"

import { IconWarning } from "../icon-warning/component.tsx"
import { ToneMark } from "../tone-mark/component.tsx"

type Props = {
  /** `FormNoticeTitle`, then the rest. */
  children: RemixNode
  /** `danger` when the form cannot be saved as it is, `warning` when it can once it is confirmed. */
  tone: "danger" | "warning"
  /**
   * Selects the form, `:has(…)`, for as long as it holds the answers the notice is about. At others it
   * turns grey.
   */
  validFor?: string
}

/**
 * What has to be read before a form is sent again, longer than the sentence of a `FormFailure` (02d,
 * 14k). It takes the focus, so it is read as a whole and a second Enter does not send the form unread.
 */
export function FormNotice(handle: Handle<Props, { titleId: string }>) {
  const titleId = `form-notice-title-${handle.id}`
  handle.context.set({ titleId })
  const { validFor } = handle.props
  const noticeStyle = css({
    display: "flex",
    gap: "var(--space-3)",
    padding: "var(--space-3) var(--space-4)",
    border: "1px solid var(--notice-line)",
    borderRadius: "var(--radius-row)",
    backgroundColor: "var(--notice-fill)",
    color: "var(--notice-text)",
    font: "var(--type-hint)",
    overflowWrap: "anywhere",
    "--notice-rule": "var(--notice-line)",
    "--notice-title": "var(--notice-text)",
    '&[data-tone="danger"]': {
      "--notice-fill": "var(--danger-tint)",
      "--notice-line": "var(--danger-line)",
      "--notice-text": "var(--danger-text)",
    },
    '&[data-tone="warning"]': {
      "--notice-fill": "var(--warning-tint)",
      "--notice-line": "var(--warning-line)",
      "--notice-mark": "var(--warning)",
      "--notice-text": "var(--warning-text)",
    },
    ...(validFor !== undefined && {
      [`form:not(${validFor}) &[data-tone]`]: {
        "--notice-fill": "var(--bg-inset)",
        "--notice-line": "var(--border-strong)",
        "--notice-mark": "var(--text-muted)",
        "--notice-rule": "var(--border-default)",
        "--notice-text": "var(--text-muted)",
        "--notice-title": "var(--text-secondary)",
      },
    }),
    "& > svg": { flex: "none", color: "var(--notice-mark)" },
    "& > div": {
      display: "grid",
      flex: 1,
      gridTemplateColumns: "minmax(0, 1fr)",
      gap: "var(--space-2)",
      minWidth: 0,
    },
    "& p": { margin: 0 },
    "& a": {
      position: "relative",
      color: "var(--danger-pressed)",
      font: "var(--type-label)",
      textUnderlineOffset: "3px",
      // As high as a finger needs.
      "&::before": {
        content: '""',
        position: "absolute",
        inset: "-12px calc(-1 * var(--space-2))",
      },
    },
  })

  return () => {
    const { children, tone } = handle.props
    return (
      <div
        aria-labelledby={titleId}
        autofocus
        data-form-notice=""
        data-tone={tone}
        mix={noticeStyle}
        role="group"
        tabIndex={-1}
      >
        {tone === "danger" ? (
          <ToneMark tone={tone} />
        ) : (
          <IconWarning size={22} />
        )}
        <div>{children}</div>
      </div>
    )
  }
}