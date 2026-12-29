import { isDateUnknown } from "../utils/partial-date.ts"
import {
  type DatePrecision,
  type DateSpan,
  type PartialDate,
} from "../utils/public/date-text.ts"

/** A date in the database: the first day of what is known, and how much of it is known. */
type DateColumns = { date: string | null; precision: DatePrecision }

/** @throws {RangeError} When the calendar does not have the day, instead of storing another one. */
export function toDateColumns(date: PartialDate): DateColumns {
  if (date.year === undefined) return { date: null, precision: date.precision }
  const firstDay = Temporal.PlainDate.from(
    {
      year: date.year,
      month: "month" in date ? date.month : 1,
      day: "day" in date ? date.day : 1,
    },
    { overflow: "reject" }
  )
  return { date: firstDay.toString(), precision: date.precision }
}

export function fromDateColumns({ date, precision }: DateColumns): PartialDate {
  if (precision === "unknown" && date === null) return { precision }
  // The constraints of the table let a date be missing only when it is unknown.
  const { day, month, year } = Temporal.PlainDate.from(date!)
  if (precision === "day") return { precision, year, month, day }
  if (precision === "month") return { precision, year, month }
  return { precision, year }
}

type SpanColumns = {
  date: string | null
  date_precision: DatePrecision
  end_date: string | null
  end_date_precision: DatePrecision | null
}

export function toSpanColumns({ start, end }: DateSpan): SpanColumns {
  const from = toDateColumns(start)
  const to = end && toDateColumns(end)
  return {
    date: from.date,
    date_precision: from.precision,
    end_date: to?.date ?? null,
    end_date_precision: to?.precision ?? null,
  }
}

/**
 * What a new date of an event changes beside itself: once some of it is known, nobody has left the event
 * without one (15r). An answer about a date that is still not known stays.
 */
export const endAnswerByDate = (date: DateSpan) =>
  isDateUnknown(date) ? {} : { is_left_undated: false }

export function fromSpanColumns(row: SpanColumns): DateSpan {
  return {
    start: fromDateColumns({ date: row.date, precision: row.date_precision }),
    end:
      row.end_date_precision === null
        ? null
        : fromDateColumns({
            date: row.end_date,
            precision: row.end_date_precision,
          }),
  }
}