-- The two values go back to Czech words, which the way up recognises. The spelling the keeper used
-- before is lost, and a text that went to a note stays there.
ALTER TABLE persons DROP CONSTRAINT persons_gender_is_known;

UPDATE persons SET gender = CASE gender WHEN 'male' THEN 'muž' WHEN 'female' THEN 'žena' END;
