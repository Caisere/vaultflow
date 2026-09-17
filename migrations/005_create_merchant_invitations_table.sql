CREATE TABLE merchant_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  merchant_id UUID NOT NULL REFERENCE merchants(id) ON DELETE CASCADE,
  invited_by_user_id UUID NOT NULL REFERENCE users(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL
  
  role VARCHAR(20) NOT NULL DEFAULT 'OWNER'
    CHECK(status IN ('OWNER', 'ADMIN', 'DEVELOPER', 'VIEWER' )),
  token_hash TEXT NOT NULL UNIQUE,

  expires_at TIMESTAMP NOT NULL,
  accepted_at TIMESTAMP,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
)