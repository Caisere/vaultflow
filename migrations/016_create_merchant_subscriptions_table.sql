CREATE TABLE merchant_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL
    REFERENCES merchants(id) ON DELETE CASCADE,
  
  plan_id UUID NOT NULL
    REFERENCES plans(id),
  
  status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE'
    CHECK(status IN ('ACTIVE', 'INACTIVE')),

  starts_at TIMESTAMP NOT NULL,
  ends_at TIMESTAMP,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)