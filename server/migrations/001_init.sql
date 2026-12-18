CREATE TABLE events (
  id          BIGSERIAL PRIMARY KEY,
  title       TEXT        NOT NULL,
  starts_at   TIMESTAMPTZ NOT NULL,                                   -- stored in UTC (F1)
  capacity    INTEGER     NOT NULL CHECK (capacity BETWEEN 1 AND 1000000), -- B5
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TYPE signup_status AS ENUM ('confirmed', 'waitlisted', 'cancelled');

CREATE TABLE signups (
  id               BIGSERIAL PRIMARY KEY,          -- also defines waitlist order (D3)
  event_id         BIGINT        NOT NULL REFERENCES events(id),
  name             TEXT          NOT NULL,
  email            TEXT          NOT NULL,          -- as typed, never returned by the API (A3)
  email_normalized TEXT          NOT NULL,          -- trim + lowercase (B1)
  status           signup_status NOT NULL,
  token_hash       TEXT          NOT NULL UNIQUE,   -- sha256(token), hex (A2)
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT now(),
  promoted_at      TIMESTAMPTZ,
  cancelled_at     TIMESTAMPTZ
);

-- One active signup per email per event; cancelled rows don't count, so re-signup works (B1, B2, D4)
CREATE UNIQUE INDEX signups_one_active_per_email
  ON signups (event_id, email_normalized)
  WHERE status <> 'cancelled';

CREATE INDEX signups_event_status_id ON signups (event_id, status, id);

-- Notification outbox (E1): written, not yet sent
CREATE TABLE outbox (
  id           BIGSERIAL PRIMARY KEY,
  type         TEXT        NOT NULL,               -- 'signup.promoted'
  payload      JSONB       NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  processed_at TIMESTAMPTZ
);
