CREATE TABLE IF NOT EXISTS enquiries (
  id uuid PRIMARY KEY,
  created timestamptz NOT NULL DEFAULT now(),
  owner text,
  name varchar(100) NOT NULL,
  email varchar(254) NOT NULL,
  service varchar(100) NOT NULL,
  brief text NOT NULL CHECK (length(brief) BETWEEN 10 AND 3000)
);
CREATE INDEX IF NOT EXISTS enquiries_created ON enquiries(created DESC);

CREATE TABLE IF NOT EXISTS studio (
  id text PRIMARY KEY,
  version text NOT NULL,
  payload text NOT NULL
);
-- Keep inventory extensions out of the catalogue served by older releases.
ALTER TABLE studio ADD COLUMN IF NOT EXISTS gear text;
