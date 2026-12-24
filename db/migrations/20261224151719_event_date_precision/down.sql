-- Without its precision, the first day of a year would read as the very day it happened, so every
-- date that is not whole is lost here, and so is every end.
UPDATE events SET date = NULL, date_precision = 'unknown' WHERE date_precision <> 'day';

ALTER TABLE events DROP CONSTRAINT events_end_date_is_as_precise;
ALTER TABLE events DROP CONSTRAINT events_date_is_as_precise;
ALTER TABLE events DROP COLUMN end_date_precision;
ALTER TABLE events DROP COLUMN end_date;
ALTER TABLE events DROP COLUMN date_precision;
