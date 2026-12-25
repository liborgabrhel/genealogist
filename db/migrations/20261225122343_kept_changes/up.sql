-- What a change that can be taken back has replaced, for as long as it can be taken back. The records
-- themselves change at once, so no other query has to know about these tables.
--
-- `schema_version` is the PRAGMA of that name. The rows are kept as the tables were then, so a change of
-- the schema ends every way back.
CREATE TABLE kept_changes (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL,
  schema_version INTEGER NOT NULL,
  undone_at TEXT,
  created_at TEXT NOT NULL
) STRICT;

CREATE INDEX kept_changes_created_at ON kept_changes (created_at);

-- `earlier` is the whole row when the change deleted it, and then `later` is NULL. Of a row that was
-- changed both hold the changed columns only. `position` is the order of the changes; they are taken back
-- from the last one. `outcome` is what became of the row when the change was taken back: it is `waiting`
-- when something it belongs to is gone and may still come back, and `replaced` when somebody has written
-- something newer.
CREATE TABLE kept_rows (
  change_id TEXT NOT NULL REFERENCES kept_changes (id) ON UPDATE CASCADE ON DELETE CASCADE,
  position INTEGER NOT NULL,
  table_name TEXT NOT NULL,
  row_key TEXT NOT NULL CHECK (json_valid(row_key)),
  earlier TEXT NOT NULL CHECK (json_valid(earlier)),
  later TEXT CHECK (json_valid(later)),
  outcome TEXT CHECK (outcome IN ('returned', 'waiting', 'replaced')),
  PRIMARY KEY (change_id, position)
) STRICT;

CREATE INDEX kept_rows_table_name_row_key ON kept_rows (table_name, row_key);
