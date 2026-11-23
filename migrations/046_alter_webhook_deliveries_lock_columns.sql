ALTER TABLE webhook_deliveries
ADD COLUMN locked_by VARCHAR (100),
ADD COLUMN locked_at TIMESTAMPTZ