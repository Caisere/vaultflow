ALTER TABLE risk_rules
DROP CONSTRAINT IF EXISTS risk_rules_name_unique;

ALTER TABLE risk_rules
ADD CONSTRAINT risk_rules_name_unique UNIQUE (name);

ALTER TABLE risk_rules
DROP CONSTRAINT IF EXISTS chk_risk_rules_severity;

ALTER TABLE risk_rules
ADD CONSTRAINT chk_risk_rules_severity
CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'));

ALTER TABLE risk_rules
DROP CONSTRAINT IF EXISTS chk_risk_rules_type;

ALTER TABLE risk_rules
ADD CONSTRAINT chk_risk_rules_type
CHECK (rule_type IN ('HIGH_AMOUNT', 'HIGH_FREQUENCY', 'REPEATED_FAILURES'))