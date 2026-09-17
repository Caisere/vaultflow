CREATE TABLE webhook_deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL
    REFERENCES merchants(id) ON DELETE CASCADE,
  
  endpoint_id UUID NOT NULL
    REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
  
  transaction_id UUID
    REFERENCES transactions(id),
  
  event_id UUID NOT NULL UNIQUE,
  event_type VARCHAR(100) NOT NULL,

  payload JSONB NOT NULL,

  status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
    CHECK(status IN ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'FLAGGED')),

  attempt_count INT NOT NULL DEFAULT 0,

  next_attemp_at TIMESTAMP,

  last_response TEXT,
  last_error TEXT,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)