CREATE TABLE risk_assessment_rule_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  assessment_id UUID NOT NULL
    REFERENCES risk_assessments(id),

  risk_rule_id UUID
    REFERENCES risk_rules(id),

  rule_name VARCHAR(150) NOT NULL,
  rule_type VARCHAR(50) NOT NULL,
  severity VARCHAR(20) NOT NULL,

  triggered BOOLEAN NOT NULL,
  score_contribution INTEGER NOT NULL DEFAULT 0,

  configuration_snapshot JSONB,

  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);