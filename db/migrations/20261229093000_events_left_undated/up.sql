-- Whether somebody has said that the date of the event is not known and is not to be looked for any more.
-- It answers a date no side of which is known, an estimate included, so a date that is filled in cannot
-- stand beside it.
ALTER TABLE events ADD COLUMN is_left_undated INTEGER NOT NULL DEFAULT 0
  CONSTRAINT events_left_undated_has_no_date CHECK (
    is_left_undated IN (0, 1)
    AND (
      is_left_undated = 0
      OR (date_precision = 'unknown' AND coalesce(end_date_precision, 'unknown') = 'unknown')
    )
  );
