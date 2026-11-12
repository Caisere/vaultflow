CREATE INDEX idx_outbox_pending_events
ON outbox_events (available_at, created_at)
WHERE status = 'PENDING';