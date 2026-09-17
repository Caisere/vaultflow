CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL 
    REFERENCES merchants(id) ON DELETE CASCADE,

  external_reference VARCHAR(255) NOT NULL,
  
  amount_minor BIGINT NOT NULL 
    CHECK(amount_minor > 0),

  currency VARCHAR(3) NOT NULL,

  status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
    CHECK(status IN ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'FLAGGED')),
  
  customer_reference VARCHAR(255),

  risk_score INT,
  risk_level VARCHAR(30),

  failure_code VARCHAR(100),

  metadata JSONB,

  processed_at TIMESTAMP,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)