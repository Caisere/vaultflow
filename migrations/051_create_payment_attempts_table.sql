CREATE TABLE payment_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  transaction_id UUID NOT NULL
    REFERENCES transactions(id),

  attempt_number INT NOT NULL
    CHECK (attempt_number > 0),

  status VARCHAR(20) NOT NULL DEFAULT 'PROCESSING'
    CHECK (status IN ('PROCESSING', 'SUCCEEDED', 'FAILED')),

  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  completed_at TIMESTAMP,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT payment_attempts_completed_at_check
    CHECK(
      (status = 'PROCESSING' AND completed_at IS NULL)
      OR
      (status IN ('SUCCEEDED', 'FAILED') and completed_at IS NOT NULL)
    ),

  UNIQUE(transaction_id, attempt_number)
)