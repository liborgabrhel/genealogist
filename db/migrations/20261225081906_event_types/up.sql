-- The types of events as a table, and whose event it is.
--
-- `key` names the five types the app itself has to recognise, whatever their names are changed to.
-- A type of the keeper's own has none.

CREATE TABLE event_types (
  id TEXT PRIMARY KEY NOT NULL,
  key TEXT UNIQUE CHECK (key IN ('birth', 'death', 'marriage', 'divorce', 'moving')),
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

-- An id made here has the shape of a CUID: a letter and 23 more letters or digits.
INSERT INTO event_types (id, key, name, created_at, updated_at)
SELECT
  'e' || substr(lower(hex(randomblob(12))), 1, 23),
  column1,
  column2,
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM (
  VALUES
    ('birth', 'Narození'),
    ('death', 'Úmrtí'),
    ('marriage', 'Sňatek'),
    ('divorce', 'Rozvod'),
    ('moving', 'Stěhování')
);

-- Every text an event has for its type, and the type it becomes. Texts that differ only in case,
-- accents or the space around them are one `word`, so one type. Nothing is joined by its meaning:
-- "Svatba" stays a type beside "Sňatek".
CREATE TABLE event_type_texts (
  text TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  word TEXT NOT NULL,
  type_id TEXT
) STRICT;

-- An empty text gets its name before the texts are compared, because somebody may have typed it.
INSERT INTO event_type_texts (text, name, word)
WITH RECURSIVE
  texts (text, name) AS (
    SELECT DISTINCT
      type,
      coalesce(nullif(trim(type, char(9, 10, 13, 32, 160)), ''), 'Neurčený typ')
    FROM events
  ),
  -- `lower()` changes no letter with an accent. The last ones are accents that a pasted text may hold
  -- as characters of their own, after the letter.
  letters (position, letter, plain) AS (
    VALUES
      (1, 'Á', 'a'), (2, 'á', 'a'), (3, 'Č', 'c'), (4, 'č', 'c'), (5, 'Ď', 'd'), (6, 'ď', 'd'),
      (7, 'É', 'e'), (8, 'é', 'e'), (9, 'Ě', 'e'), (10, 'ě', 'e'), (11, 'Í', 'i'), (12, 'í', 'i'),
      (13, 'Ň', 'n'), (14, 'ň', 'n'), (15, 'Ó', 'o'), (16, 'ó', 'o'), (17, 'Ř', 'r'), (18, 'ř', 'r'),
      (19, 'Š', 's'), (20, 'š', 's'), (21, 'Ť', 't'), (22, 'ť', 't'), (23, 'Ú', 'u'), (24, 'ú', 'u'),
      (25, 'Ů', 'u'), (26, 'ů', 'u'), (27, 'Ý', 'y'), (28, 'ý', 'y'), (29, 'Ž', 'z'), (30, 'ž', 'z'),
      (31, 'Ä', 'a'), (32, 'ä', 'a'), (33, 'Ĺ', 'l'), (34, 'ĺ', 'l'), (35, 'Ľ', 'l'), (36, 'ľ', 'l'),
      (37, 'Ô', 'o'), (38, 'ô', 'o'), (39, 'Ö', 'o'), (40, 'ö', 'o'), (41, 'Ŕ', 'r'), (42, 'ŕ', 'r'),
      (43, 'Ü', 'u'), (44, 'ü', 'u'),
      (45, char(769), ''), (46, char(780), ''), (47, char(778), ''), (48, char(776), ''),
      (49, char(770), '')
  ),
  words (text, name, word, position) AS (
    SELECT text, name, lower(name), 0 FROM texts
    UNION ALL
    SELECT words.text, words.name, replace(words.word, letters.letter, letters.plain), letters.position
    FROM words
    JOIN letters ON letters.position = words.position + 1
  )
SELECT text, name, word FROM words WHERE position = (SELECT max(position) FROM letters);

UPDATE event_type_texts SET type_id = (
  SELECT id FROM event_types WHERE key = CASE
    WHEN event_type_texts.word IN ('birth', 'narozeni') THEN 'birth'
    WHEN event_type_texts.word IN ('death', 'umrti') THEN 'death'
    WHEN event_type_texts.word IN ('marriage', 'snatek') THEN 'marriage'
    WHEN event_type_texts.word IN ('divorce', 'rozvod') THEN 'divorce'
    WHEN event_type_texts.word IN ('moving', 'stehovani') THEN 'moving'
  END
);

-- A type of the keeper's own is named as it was written most often, or first.
INSERT INTO event_types (id, name, created_at, updated_at)
SELECT
  'e' || substr(lower(hex(randomblob(12))), 1, 23),
  name,
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM (
  SELECT
    event_type_texts.name AS name,
    row_number() OVER (
      PARTITION BY event_type_texts.word
      ORDER BY count(*) DESC, min(events.created_at), event_type_texts.name
    ) AS place
  FROM event_type_texts
  JOIN events ON events.type = event_type_texts.text
  WHERE event_type_texts.type_id IS NULL
  GROUP BY event_type_texts.word, event_type_texts.name
)
WHERE place = 1;

UPDATE event_type_texts SET type_id = (
  SELECT event_types.id
  FROM event_types
  JOIN event_type_texts AS named ON named.name = event_types.name
  WHERE named.word = event_type_texts.word
)
WHERE type_id IS NULL;

-- Changed in place: dropping `events` to make it anew would delete every link in `person_events`.
ALTER TABLE events ADD COLUMN type_id TEXT
  REFERENCES event_types (id) ON UPDATE CASCADE ON DELETE RESTRICT;
UPDATE events SET type_id = (
  SELECT type_id FROM event_type_texts WHERE event_type_texts.text = events.type
);
ALTER TABLE events ALTER COLUMN type_id SET NOT NULL;

DROP INDEX events_type;
ALTER TABLE events DROP COLUMN type;
CREATE INDEX events_type_id ON events (type_id);
DROP TABLE event_type_texts;

-- The name of the type stands in for a missing name, so one that only repeats it says nothing.
ALTER TABLE events ALTER COLUMN name DROP NOT NULL;
UPDATE events SET name = NULL
WHERE trim(name, char(9, 10, 13, 32, 160)) IN (
  '', (SELECT event_types.name FROM event_types WHERE event_types.id = events.type_id)
);

-- `own`: it is the person's event, their birth or their wedding. `related`: it is on their timeline
-- and is somebody else's, as the birth of a son is on his mother's. NULL: the link is older than this
-- column and nobody has said. The app writes one of the two, and counts NULL for neither.
ALTER TABLE person_events ADD COLUMN role TEXT CHECK (role IN ('own', 'related'));

-- An event linked to one person is taken for theirs.
UPDATE person_events SET role = 'own' WHERE event_id IN (
  SELECT event_id FROM person_events GROUP BY event_id HAVING count(*) = 1
);

-- The death of somebody marked as living is that of a person near to them, or the mark is wrong: a form
-- for a new person starts with it on. Nothing here says which.
UPDATE person_events SET role = NULL
WHERE person_id IN (SELECT id FROM persons WHERE is_alive = 1)
  AND event_id IN (
    SELECT events.id
    FROM events
    JOIN event_types ON event_types.id = events.type_id
    WHERE event_types.key = 'death'
  );

-- Nobody is born or dies twice, and nothing here says which of the events is theirs.
UPDATE person_events SET role = NULL WHERE (person_id, event_id) IN (
  SELECT person_id, event_id
  FROM (
    SELECT
      person_events.person_id,
      person_events.event_id,
      count(*) OVER (PARTITION BY person_events.person_id, events.type_id) AS total
    FROM person_events
    JOIN events ON events.id = person_events.event_id
    JOIN event_types ON event_types.id = events.type_id
    WHERE person_events.role = 'own' AND event_types.key IN ('birth', 'death')
  )
  WHERE total > 1
);
