-- The whole of the family tree: persons, how they relate, and what is known about them.
--
-- Every id is a CUID the app makes. `created_at` and `updated_at` are UTC instants as ISO 8601
-- text with milliseconds (`2026-12-24T12:00:00.000Z`), always the same length, so comparing them
-- as text orders them in time.

CREATE TABLE persons (
  id TEXT PRIMARY KEY NOT NULL,
  first_name TEXT,
  last_name TEXT NOT NULL,
  -- e.g. for women who changed their last name after marriage
  birth_last_name TEXT,
  is_alive INTEGER NOT NULL DEFAULT 1 CHECK (is_alive IN (0, 1)),
  gender TEXT,
  nationality TEXT,
  ethnicity TEXT,
  religious_affiliation TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE INDEX persons_last_name_first_name ON persons (last_name, first_name);
CREATE INDEX persons_birth_last_name ON persons (birth_last_name);
CREATE INDEX persons_is_alive ON persons (is_alive);

-- e.g. parent, child, sibling, spouse, partner, ex-spouse, step-parent
CREATE TABLE relationship_types (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE relationships (
  id TEXT PRIMARY KEY NOT NULL,
  source_person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  target_person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  type_id TEXT NOT NULL REFERENCES relationship_types (id) ON UPDATE CASCADE ON DELETE RESTRICT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE INDEX relationships_source_target_type
  ON relationships (source_person_id, target_person_id, type_id);
CREATE INDEX relationships_target_person_id ON relationships (target_person_id);
CREATE INDEX relationships_type_id ON relationships (type_id);

CREATE TABLE professions (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE INDEX professions_name ON professions (name);

CREATE TABLE residences (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  building_number TEXT,
  street TEXT,
  city TEXT,
  postal_code TEXT,
  country TEXT NOT NULL,
  state TEXT,
  coordinates TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE INDEX residences_country_state_city ON residences (country, state, city);
CREATE INDEX residences_postal_code ON residences (postal_code);

-- e.g. portrait, group photo, event photo, location photo, document photo
CREATE TABLE photo_types (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

-- The file itself is in the row, so one database file is the whole of the archive.
CREATE TABLE photos (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  alt_text TEXT,
  file_name TEXT NOT NULL UNIQUE,
  content_type TEXT NOT NULL,
  type_id TEXT REFERENCES photo_types (id) ON UPDATE CASCADE ON DELETE SET NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  -- Last, so that reading the other columns never walks through the file.
  content BLOB NOT NULL
) STRICT;

CREATE INDEX photos_name ON photos (name);
CREATE INDEX photos_type_id ON photos (type_id);

-- e.g. birth certificate, marriage certificate, diploma, passport
CREATE TABLE document_types (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE TABLE documents (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  file_name TEXT NOT NULL UNIQUE,
  content_type TEXT NOT NULL,
  type_id TEXT REFERENCES document_types (id) ON UPDATE CASCADE ON DELETE SET NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  content BLOB NOT NULL
) STRICT;

CREATE INDEX documents_name ON documents (name);
CREATE INDEX documents_type_id ON documents (type_id);

-- `type` is e.g. birth, death, marriage, graduation, military service. `date` is a calendar day
-- (`1950-02-03`), not an instant.
CREATE TABLE events (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  type TEXT NOT NULL,
  date TEXT,
  place TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE INDEX events_name ON events (name);
CREATE INDEX events_type ON events (type);
CREATE INDEX events_date ON events (date);
CREATE INDEX events_place ON events (place);

-- Who each profession, residence, photo, document and event belongs to.

CREATE TABLE person_professions (
  person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  profession_id TEXT NOT NULL REFERENCES professions (id) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY (person_id, profession_id)
) STRICT;

CREATE INDEX person_professions_profession_id ON person_professions (profession_id);

CREATE TABLE person_residences (
  person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  residence_id TEXT NOT NULL REFERENCES residences (id) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY (person_id, residence_id)
) STRICT;

CREATE INDEX person_residences_residence_id ON person_residences (residence_id);

CREATE TABLE person_photos (
  person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  photo_id TEXT NOT NULL REFERENCES photos (id) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY (person_id, photo_id)
) STRICT;

CREATE INDEX person_photos_photo_id ON person_photos (photo_id);

CREATE TABLE person_documents (
  person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  document_id TEXT NOT NULL REFERENCES documents (id) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY (person_id, document_id)
) STRICT;

CREATE INDEX person_documents_document_id ON person_documents (document_id);

CREATE TABLE person_events (
  person_id TEXT NOT NULL REFERENCES persons (id) ON UPDATE CASCADE ON DELETE CASCADE,
  event_id TEXT NOT NULL REFERENCES events (id) ON UPDATE CASCADE ON DELETE CASCADE,
  PRIMARY KEY (person_id, event_id)
) STRICT;

CREATE INDEX person_events_event_id ON person_events (event_id);
