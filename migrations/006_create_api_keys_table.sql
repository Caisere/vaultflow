CREATE TABLE api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL 
    REFERENCES merchants(id) ON DELETE CASCADE,

  name VARCHAR(100) NOT NULL,
  key_identifier VARCHAR(100) NOT NULL UNIQUE,
  key_prefix VARCHAR(30) NOT NULL,
  secret_hash TEXT NOT NULL,

  environment VARCHAR(10) NOT NULL, 
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
    CHECK(status IN ('ACTIVE', 'INACTIVE')),
  
  created_by_user_id UUID NOT NULL 
    REFERENCES users(id),
  
  revoked_at TIMESTAMP,
  expires_at TIMESTAMP,
  last_used_at TIMESTAMP,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)