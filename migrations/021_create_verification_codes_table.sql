CREATE TABLE verification_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  user_id UUID NOT NULL 
    REFERENCES users(id) ON DELETE CASCADE,
  
  code_hash VARCHAR(255) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE'
    CHECK(status IN ('ACTIVE', 'USED', 'SUPERSIDED')),
  attempts INT DEFAULT 0,
  expired_at TIMESTAMP NOT NULL,
  verified_at TIMESTAMP,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)