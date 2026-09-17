CREATE TABLE merchant_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  merchant_id UUID NOT NULL REFERENCE merchants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCE users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL DEFAULT 'OWNER'
    CHECK(status IN ('OWNER', 'ADMIN', 'DEVELOPER', 'VIEWER' )),

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

  UNIQUE(merchant_id, user_id)
)

