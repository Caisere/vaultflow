ALTER TABLE payment_attempts
DROP CONSTRAINT IS EXISTS payment_attempts_status_check;

ALTER TABLE payment_attempts
ADD CONSTRAINT payment_attempts_completed_at_check 
CHECK (status IN ('PROCESSING', 'SUCCEEDED', 'FAILED', 'UNKNOWN'))