ALTER TABLE payment_attempts
ADD COLUMN idempotency_key VARCHAR(255) NOT NULL,
ADD COLUMN failure_reason VARCHAR(255),
ADD COLUMN processor_reference VARCHAR(255),
ADD COLUMN locked_by VARCHAR(100),
ADD COLUMN locked_at TIMESTAMP;