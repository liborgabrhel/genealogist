-- A relationship has one of nine types, and is two rows, one from each side.
--
-- A row reads "source is `type` of target": the parent is the source of `parent` and the target of
-- `child`. The types are fixed, because the tree is drawn by them, and the app has the words for them.

-- What was written, with the type it becomes. A row with none cannot be kept: nobody here knows what it
-- means, or it relates somebody to themselves.
CREATE TABLE written_relationships (
  position INTEGER PRIMARY KEY NOT NULL,
  id TEXT NOT NULL,
  source_person_id TEXT NOT NULL,
  target_person_id TEXT NOT NULL,
  text TEXT NOT NULL,
  type TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

INSERT INTO written_relationships
SELECT
  row_number() OVER (ORDER BY relationships.created_at, relationships.id),
  relationships.id,
  source_person_id,
  target_person_id,
  trim(name, char(9, 10, 13, 32, 160)),
  CASE
    WHEN source_person_id <> target_person_id
      AND lower(trim(name, char(9, 10, 13, 32, 160))) IN (
        'parent', 'child', 'spouse', 'ex-spouse', 'partner', 'ex-partner',
        'step-parent', 'step-child', 'sibling'
      )
    THEN lower(trim(name, char(9, 10, 13, 32, 160)))
  END,
  nullif(trim(note, char(9, 10, 13, 32, 160)), ''),
  relationships.created_at,
  relationships.updated_at
FROM relationships
JOIN relationship_types ON relationship_types.id = relationships.type_id;

CREATE INDEX written_relationships_source_target_type
  ON written_relationships (source_person_id, target_person_id, type);

DROP TABLE relationships;
DROP TABLE relationship_types;

-- `inverse_type` is what the target is to the source. The key on it finds the other row, so neither can be
-- written or changed alone, and deleting one deletes both. It waits for the end of a transaction.
CREATE TABLE relationships (
  id TEXT PRIMARY KEY NOT NULL,
  source_person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  target_person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  type TEXT NOT NULL CONSTRAINT relationships_type_is_known CHECK (type IN (
    'parent', 'child', 'spouse', 'ex-spouse', 'partner', 'ex-partner',
    'step-parent', 'step-child', 'sibling'
  )),
  inverse_type TEXT NOT NULL GENERATED ALWAYS AS (
    CASE type
      WHEN 'parent' THEN 'child'
      WHEN 'child' THEN 'parent'
      WHEN 'step-parent' THEN 'step-child'
      WHEN 'step-child' THEN 'step-parent'
      ELSE type
    END
  ) STORED,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (source_person_id <> target_person_id),
  UNIQUE (source_person_id, target_person_id, type),
  FOREIGN KEY (target_person_id, source_person_id, inverse_type)
    REFERENCES relationships (source_person_id, target_person_id, type)
    ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED
) STRICT;

-- For the relatives of a person, and for the key above.
CREATE INDEX relationships_target_source_inverse_type
  ON relationships (target_person_id, source_person_id, inverse_type);

-- Of a relationship written more than once the oldest row stays.
INSERT INTO relationships
  (id, source_person_id, target_person_id, type, created_at, updated_at)
SELECT id, source_person_id, target_person_id, type, created_at, updated_at
FROM written_relationships
WHERE position IN (
  SELECT min(position)
  FROM written_relationships
  WHERE type IS NOT NULL
  GROUP BY source_person_id, target_person_id, type
);

-- An id made here has the shape of a CUID: a letter and 23 more letters or digits.
INSERT INTO relationships
  (id, source_person_id, target_person_id, type, created_at, updated_at)
SELECT
  'r' || substr(lower(hex(randomblob(12))), 1, 23),
  target_person_id,
  source_person_id,
  inverse_type,
  created_at,
  updated_at
FROM relationships
WHERE true
ON CONFLICT (source_person_id, target_person_id, type) DO NOTHING;

-- Both rows carry the same note: whatever was written at either of them, each text once.
UPDATE relationships SET note = (
  SELECT group_concat(note, char(10) ORDER BY position)
  FROM (
    SELECT written.note, min(written.position) AS position
    FROM written_relationships AS written
    WHERE written.note IS NOT NULL
      AND (written.source_person_id, written.target_person_id, written.type) IN (
        VALUES
          (relationships.source_person_id, relationships.target_person_id, relationships.type),
          (relationships.target_person_id, relationships.source_person_id, relationships.inverse_type)
      )
    GROUP BY written.note
  )
);

-- What cannot be kept goes to the end of the target's note, so it is not lost. The id is there because
-- a family has several people of one name.
UPDATE persons
SET note = coalesce(nullif(note, '') || char(10), '') || (
  SELECT group_concat(
    'Vztah: ' || trim(written.text || ' ' || coalesce(source.first_name || ' ', '') || source.last_name)
      || ' (' || source.id || ')' || coalesce(' — ' || written.note, ''),
    char(10) ORDER BY written.position
  )
  FROM written_relationships AS written
  JOIN persons AS source ON source.id = written.source_person_id
  WHERE written.type IS NULL AND written.target_person_id = persons.id
)
WHERE id IN (SELECT target_person_id FROM written_relationships WHERE type IS NULL);

DROP TABLE written_relationships;
