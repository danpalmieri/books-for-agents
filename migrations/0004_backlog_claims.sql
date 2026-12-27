-- Backlog items an agent has taken to work on, so that two sessions do not
-- pick the same one. A claim is only a reservation: it expires by itself, and
-- a published item leaves its backlog whether or not it was claimed.
CREATE TABLE backlog_claims (
  -- 'book:<backlog title>', 'pt:<slug>' or 'es:<slug>'
  item       TEXT PRIMARY KEY,
  -- Returned to the agent that took the item, to take it again or renew it.
  claim      TEXT NOT NULL,
  -- Unix time in milliseconds.
  expires_at INTEGER NOT NULL
);
