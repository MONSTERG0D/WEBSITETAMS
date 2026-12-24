-- THE AAMIR SHEIKH - database schema, migration 0005 (the message form)
-- Safe to run more than once. Adds one table and one index, and changes nothing that is already there.
-- Until it has run, the form works too: messages then arrive by email only.

-- ---------------------------------------------------------------- messages
-- What visitors send with the form on the contact page. No account needed.
--   kind     message   a question or an idea
--            quote     a price request: the services they picked, and how to reach them
--            feedback  a rating, words, or both
--   status   new       waiting for the owner
--            done      answered
--            spam      caught by the form's trap, or marked by the owner
-- email is only filled in when it is a real address. contact holds anything else they left, a phone number as a rule.
-- data_json holds the picks: services, likes, timing, liked.
-- mailed says whether the owner got an email about it.
-- Kept for a year, spam for 30 days (functions/_lib/retention.js).
CREATE TABLE IF NOT EXISTS messages (
  id          TEXT PRIMARY KEY,
  kind        TEXT NOT NULL CHECK (kind IN ('message', 'quote', 'feedback')),
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'done', 'spam')),
  name        TEXT,
  email       TEXT COLLATE NOCASE,
  contact     TEXT,
  topic       TEXT,
  budget      TEXT,
  body        TEXT,
  rating      INTEGER CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  data_json   TEXT CHECK (data_json IS NULL OR json_valid(data_json)),
  lang        TEXT,
  country     TEXT,
  mailed      INTEGER NOT NULL DEFAULT 0 CHECK (mailed IN (0, 1)),
  created_at  INTEGER NOT NULL DEFAULT (CAST(strftime('%s','now') AS INTEGER)),
  done_at     INTEGER
);
CREATE INDEX IF NOT EXISTS messages_status_idx ON messages (status, created_at);
CREATE INDEX IF NOT EXISTS messages_time_idx   ON messages (created_at);
CREATE INDEX IF NOT EXISTS messages_email_idx  ON messages (email);

-- Finds the part of an order that a payment belongs to, without reading every part there is.
CREATE INDEX IF NOT EXISTS order_parts_payment_idx ON order_parts (payment_id);

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (5, 'messages');
