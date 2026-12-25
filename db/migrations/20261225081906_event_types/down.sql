-- A built-in type goes back to its key, which the way up recognises, and any other to its name. What
-- only the new schema can hold is lost: whose event it is, the new name of a built-in type and the
-- different spellings of one type. The way up works the first of them out again, without what was
-- corrected since.
ALTER TABLE person_events DROP COLUMN role;

ALTER TABLE events ADD COLUMN type TEXT;
UPDATE events SET
  type = (SELECT coalesce(key, name) FROM event_types WHERE event_types.id = events.type_id),
  name = coalesce(name, (SELECT name FROM event_types WHERE event_types.id = events.type_id));
ALTER TABLE events ALTER COLUMN type SET NOT NULL;
ALTER TABLE events ALTER COLUMN name SET NOT NULL;

DROP INDEX events_type_id;
ALTER TABLE events DROP COLUMN type_id;
CREATE INDEX events_type ON events (type);
DROP TABLE event_types;
