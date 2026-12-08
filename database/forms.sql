CREATE TABLE IF NOT EXISTS copa_forms (
  id uuid PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('registration','survey')),
  opens_at timestamptz NOT NULL,
  closes_at timestamptz NOT NULL CHECK (closes_at > opens_at),
  capacity integer CHECK (capacity > 0),
  questions jsonb NOT NULL,
  published boolean NOT NULL DEFAULT false,
  revision integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS copa_responses (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  form_id uuid NOT NULL REFERENCES copa_forms(id),
  receipt uuid NOT NULL,
  answers jsonb NOT NULL,
  submitted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  review text NOT NULL DEFAULT 'pending' CHECK (review IN ('pending','approved','excluded')),
  UNIQUE (form_id, receipt)
);
