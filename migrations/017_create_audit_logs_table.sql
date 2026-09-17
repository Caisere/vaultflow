CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL
    REFERENCES merchants(id) ON DELETE CASCADE,
  
  actor_user_id UUID NOT NULL
    REFERENCES users(id),
  
  action VARCHAR(100) NOT NULL,

  resource_type VARCHAR(100) NOT NULL,
  resource_id UUID,

  metadata JSONB,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)