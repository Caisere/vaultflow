ALTER TABLE webhook_deliveries
ADD COLUMN queued_at TIMESTAMPTZ,
ADD COLUMN queue_locked_at TIMESTAMPTZ,
ADD COLUMN queue_locked_by VARCHAR (100),
ADD COLUMN queue_attempts INT NOT NULL DEFAULT 0
  CHECK(queue_attempts >= 0),
ADD COLUMN queue_last_error TEXT;