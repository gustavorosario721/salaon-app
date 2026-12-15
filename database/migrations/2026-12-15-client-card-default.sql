BEGIN;

ALTER TABLE client_saved_cards
  ADD COLUMN IF NOT EXISTS is_default BOOLEAN NOT NULL DEFAULT FALSE;

WITH ranked_cards AS (
  SELECT
    id,
    ROW_NUMBER() OVER (
      PARTITION BY salon_id, client_id
      ORDER BY created_at DESC, id DESC
    ) AS position
  FROM client_saved_cards
)
UPDATE client_saved_cards AS cards
SET is_default = TRUE
FROM ranked_cards
WHERE cards.id = ranked_cards.id
  AND ranked_cards.position = 1
  AND NOT EXISTS (
    SELECT 1
    FROM client_saved_cards AS existing
    WHERE existing.salon_id = cards.salon_id
      AND existing.client_id = cards.client_id
      AND existing.is_default = TRUE
  );

CREATE UNIQUE INDEX IF NOT EXISTS idx_client_saved_cards_default
  ON client_saved_cards(salon_id, client_id)
  WHERE is_default = TRUE;

CREATE TABLE IF NOT EXISTS user_avatars (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  salon_id INTEGER NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  avatar_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
