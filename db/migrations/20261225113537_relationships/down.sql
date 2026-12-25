-- The types go back to a table, named by the keys, which the way up recognises. What the way up changed
-- stays so: a relationship has both of its rows, one written twice is there once, and a row it did not
-- understand is a line in a person's note. The spelling of the types and types without a relationship
-- are lost.
CREATE TABLE relationship_types (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

INSERT INTO relationship_types (id, name, created_at, updated_at)
SELECT
  't' || substr(lower(hex(randomblob(12))), 1, 23),
  type,
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
  strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM (SELECT DISTINCT type FROM relationships);

ALTER TABLE relationships RENAME TO typed_relationships;
DROP INDEX relationships_target_source_inverse_type;

CREATE TABLE relationships (
  id TEXT PRIMARY KEY NOT NULL,
  source_person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  target_person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  type_id TEXT NOT NULL REFERENCES relationship_types (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

INSERT INTO relationships
SELECT
  typed_relationships.id,
  source_person_id,
  target_person_id,
  relationship_types.id,
  note,
  typed_relationships.created_at,
  typed_relationships.updated_at
FROM typed_relationships
JOIN relationship_types ON relationship_types.name = typed_relationships.type;

DROP TABLE typed_relationships;

CREATE INDEX relationships_source_target_type
  ON relationships (source_person_id, target_person_id, type_id);
CREATE INDEX relationships_target_person_id ON relationships (target_person_id);
CREATE INDEX relationships_type_id ON relationships (type_id);
