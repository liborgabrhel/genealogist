-- How exact the date of an event is, and when the event ended.
--
-- `date` is the first day of what is known: `1940-09-01` with `month` is "9. 1940", `1931-01-01`
-- with `year` is "1931" and with `around` "okolo 1931". With `unknown` it is the first day of an
-- estimated year, which only sorts the event, or NULL. An `end_date_precision` of NULL means that the
-- event has no end; `unknown` that it ended and nobody knows when.

ALTER TABLE events ADD COLUMN date_precision TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE events ADD COLUMN end_date TEXT;
ALTER TABLE events ADD COLUMN end_date_precision TEXT;

UPDATE events SET date_precision = 'day' WHERE date IS NOT NULL;

-- `IS` and `IS NOT NULL`, because a CHECK that comes out as NULL lets the row in. `date()` turns
-- what is no calendar day into NULL and 30 February into 2 March, so neither equals the text.
ALTER TABLE events ADD CONSTRAINT events_date_is_as_precise CHECK (
  CASE date_precision
    WHEN 'day' THEN date IS NOT NULL AND date IS date(date)
    WHEN 'month' THEN date IS NOT NULL AND date IS date(date, 'start of month')
    WHEN 'year' THEN date IS NOT NULL AND date IS date(date, 'start of year')
    WHEN 'around' THEN date IS NOT NULL AND date IS date(date, 'start of year')
    WHEN 'unknown' THEN date IS date(date, 'start of year')
    ELSE 0
  END
);

ALTER TABLE events ADD CONSTRAINT events_end_date_is_as_precise CHECK (
  CASE
    WHEN end_date_precision IS NULL THEN end_date IS NULL
    WHEN end_date_precision = 'day' THEN end_date IS NOT NULL AND end_date IS date(end_date)
    WHEN end_date_precision = 'month'
      THEN end_date IS NOT NULL AND end_date IS date(end_date, 'start of month')
    WHEN end_date_precision IN ('year', 'around')
      THEN end_date IS NOT NULL AND end_date IS date(end_date, 'start of year')
    WHEN end_date_precision = 'unknown' THEN end_date IS date(end_date, 'start of year')
    ELSE 0
  END
);
