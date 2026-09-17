CREATE TABLE risk_assessments(
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  transaction_id UUID NOT NULL
    REFERENCES transactions(id) ON DELETE CASCADE,
  
  risk_score INT NOT NULL,
  risk_level VARCHAR(20) NOT NULL,

  decision VARCHAR(30) NOT NULL,
  reasons JSONB,
  rules_evaluated JSONB,

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
)