-- What the app answered to a form it saved, for the same form sent once more. `id` is the key the form
-- came with, `fingerprint` a hash of all that was in it, and `answer` the headers of the answer, a JSON
-- list of names and values. The answer can name a person, so a row lives for an hour.
CREATE TABLE sent_forms (
  id TEXT PRIMARY KEY NOT NULL,
  fingerprint TEXT NOT NULL,
  answer TEXT NOT NULL CHECK (json_valid(answer)),
  created_at TEXT NOT NULL
) STRICT;
