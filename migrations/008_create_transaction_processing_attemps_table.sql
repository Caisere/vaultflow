CREATE TABLE transaction_processing_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  transaction_id UUID NOT NULL 
    REFERENCES transactions(id) ON DELETE CASCADE,
    
  attempt_number INT NOT NULL,
  status VARCHAR(30) NOT NULL,
  worker_id VARCHAR(100),
  error TEXT,
  started_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP,

  UNIQUE(transaction_id, attempt_number)
)