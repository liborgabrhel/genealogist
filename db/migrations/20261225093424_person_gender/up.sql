-- The sex of a person is `male`, `female` or NULL, which says only that the archive does not have it.
-- The tree draws a person by it, so a text of the keeper's own cannot stay in the column.
--
-- A text is recognised without its case, its accents, the space around it and a full stop after it. One
-- that means nothing here goes to the end of the person's note, so it is not lost.
CREATE TABLE person_gender_texts (
  text TEXT PRIMARY KEY NOT NULL,
  word TEXT NOT NULL
) STRICT;

INSERT INTO person_gender_texts (text, word)
WITH RECURSIVE
  -- The letters of the words below. `lower()` changes no letter with an accent, and the last two are
  -- accents that a pasted text may hold as characters of their own, after the letter.
  letters (position, letter, plain) AS (
    VALUES
      (1, 'Á', 'a'), (2, 'á', 'a'), (3, 'É', 'e'), (4, 'é', 'e'), (5, 'Ě', 'e'), (6, 'ě', 'e'),
      (7, 'Š', 's'), (8, 'š', 's'), (9, 'Ý', 'y'), (10, 'ý', 'y'), (11, 'Ž', 'z'), (12, 'ž', 'z'),
      (13, char(769), ''), (14, char(780), '')
  ),
  words (text, word, position) AS (
    SELECT DISTINCT gender, lower(trim(gender, '.' || char(9, 10, 13, 32, 160))), 0
    FROM persons
    WHERE gender IS NOT NULL
    UNION ALL
    SELECT words.text, replace(words.word, letters.letter, letters.plain), letters.position
    FROM words
    JOIN letters ON letters.position = words.position + 1
  )
SELECT text, word FROM words WHERE position = (SELECT max(position) FROM letters);

UPDATE persons
SET note = coalesce(nullif(note, '') || char(10), '')
  || 'Pohlaví: ' || trim(gender, char(9, 10, 13, 32, 160))
WHERE gender IN (
  SELECT text FROM person_gender_texts WHERE word NOT IN (
    'muz', 'muzske', 'muzsky', 'male', 'man', 'm', '♂',
    'zena', 'zenske', 'zensky', 'female', 'woman', 'f', 'z', '♀',
    '', '?', '-', '–', '—', 'neuvedeno', 'nezjisteno',
    'nezname', 'neznamy', 'neznama', 'neznamo', 'unknown'
  )
);

UPDATE persons SET gender = (
  SELECT CASE
    WHEN word IN ('muz', 'muzske', 'muzsky', 'male', 'man', 'm', '♂') THEN 'male'
    WHEN word IN ('zena', 'zenske', 'zensky', 'female', 'woman', 'f', 'z', '♀') THEN 'female'
  END
  FROM person_gender_texts
  WHERE person_gender_texts.text = persons.gender
);

DROP TABLE person_gender_texts;

ALTER TABLE persons ADD CONSTRAINT persons_gender_is_known
  CHECK (gender IN ('male', 'female'));
