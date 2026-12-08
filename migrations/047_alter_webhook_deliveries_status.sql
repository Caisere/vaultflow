ALTER TABLE webhook_deliveries
DROP CONSTRAINT IF EXISTS webhook_deliveries_status_check;

ALTER TABLE webhook_deliveries
ADD CONSTRAINT webhook_deliveries_status_check CHECK (status IN ('PENDING', 'PROCESSING', 'DELIVERED', 'FAILED', 'REQUIRE_ATTENTION'));