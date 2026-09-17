CREATE TABLE webhook_endpoints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL
    REFERENCES merchants(id) ON DELETE CASCADE,
    
  created_by_user_id UUID NOT NULL
    REFERENCES users(id), 
  
  url TEXT  NOT NULL,
  description VARCHAR(255),

  secret_encrypted TEXT NOT NULL,

  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
    CHECK(status IN ('ACTIVE', 'INACTIVE')),

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)