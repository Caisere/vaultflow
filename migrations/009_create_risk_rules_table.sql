CREATE TABLE risk_rules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(150) NOT NULL,
  rule_type VARCHAR(50) NOT NULL,

  configuration JSONB NOT NULL,

  severity VARCHAR(20) NOT NULL,

  is_active BOOLEAN NOT NOT DEFAULT TRUE,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
)