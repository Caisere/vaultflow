ALTER TABLE webhook_deliveries
ADD COLUMN recovery_attempts INT NOT NULL DEFAULT 0 
CHECK(recovery_attempts >= 0);