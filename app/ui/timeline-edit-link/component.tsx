import { css, type Handle } from "remix/component"

import { describeDate } from "../../utils/describe-date.ts"
import { type DateSpan } from "../../utils/public/date-text.ts"
import { hiddenTextStyle } from "../public/hidden-text-style.ts"

type Props = {
  date: DateSpan
  href: string
  /** By which the focus finds the event once a dialog about it is gone. */
  id: string
  /** The address leads to this event. */
  isFocused?: boolean
  /** What the event is called where the link stands. */
  title: string
}

const editStyle = css({
  gridArea: "1 / 3",
  alignSelf: "start",
  position: "relative",
  color: "var(--accent-hover)",
  font: "var(--type-label)",
  textDecoration: "none",
  textUnderlineOffset: "3px",
  whiteSpace: "nowrap",
  "&:hover": { textDecoration: "underline" },
  // As large as a finger needs, and more of it above, away from the links in the name under it.
  "&::before": {
    content: '""',
    position: "absolute",
    inset: "-18px -12px -6px",
  },
  "@container (width >= 480px)": {
    gridArea: "1 / 4",
    marginTop: "1px",
    // In the corner of the card, whose `TimelineTitle` leaves it the room.
    "[data-has-cards] > * > &": { margin: "13px 17px 0 0" },
  },
})

/** The way from a `TimelineEntry` to the form of its event (15j). */
export function TimelineEditLink(handle: Handle<Props>) {
  return () => {
    const { date, href, id, isFocused, title } = handle.props
    const { spoken, text } = describeDate(date)
    return (
      <a
        autofocus={isFocused}
        // The card may have another link to the form, and a save changes the text of this one.
        data-next-focus={id}
        data-rmx-reset-scroll="manual"
        href={href}
        id={id}
        mix={editStyle}
      >
        Upravit
        {/* Of several events of one type only the date tells which it is. */}
        <span mix={hiddenTextStyle}>
          {` událost: ${title}, ${spoken ?? text}`}
        </span>
      </a>
    )
  }
}