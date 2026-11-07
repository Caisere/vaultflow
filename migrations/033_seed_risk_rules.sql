INSERT INTO risk_rules (name, rule_type, configuration, severity, score_weight) VALUES

('High-value NGN transaction (₦500,000+)', 'HIGH_AMOUNT', '{"currency":"NGN","min_amount_minor":50000000}', 'MEDIUM', 30),

('High-value USD transaction ($5,000+)', 'HIGH_AMOUNT', '{"currency":"USD","min_amount_minor":500000}', 'MEDIUM', 30),

('Many transactions from one customer in an hour', 'HIGH_FREQUENCY', '{"window_minutes":60,"max_count":20}', 'HIGH', 40),

('Repeated failed attempts by one customer', 'REPEATED_FAILURES', '{"window_minutes":60,"min_failures":5,"statuses":["FAILED","DECLINED"]}', 'HIGH', 40)

ON CONFLICT (name) DO NOTHING;