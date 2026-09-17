CREATE TABLE idempotency_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL
    REFERENCES merchants(id) ON DELETE CASCADE,

  key VARCHAR(255) NOT NULL,

  request_hash TEXT NOT NULL,

  transaction_id UUID NOT NULL 
    REFERENCES transactions(id),
  
  status VARCHAR(30) NOT NULL,

  response_status INT,
  response_body JSONB,

  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(merchant_id, key)
)