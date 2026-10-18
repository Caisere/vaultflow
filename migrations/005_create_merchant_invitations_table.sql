CREATE TABLE merchant_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL 
    REFERENCES merchants(id) ON DELETE CASCADE,

  invited_by_user_id UUID NOT NULL 
    REFERENCES users(id) ON DELETE CASCADE,

  email VARCHAR(255) NOT NULL,
  
  role VARCHAR(20) NOT NULL DEFAULT 'OWNER'
    CHECK(role IN ('OWNER', 'ADMIN', 'DEVELOPER', 'VIEWER')),
  token_hash TEXT NOT NULL UNIQUE, // create an index for this column for fast lookups

  expires_at TIMESTAMP NOT NULL,
  accepted_at TIMESTAMP,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)