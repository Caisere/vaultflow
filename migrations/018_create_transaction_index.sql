CREATE INDEX idx_transactions_merchant_created ON transactions (merchant_id, created_at);
CREATE INDEX idx_transactions_merchant_status ON transactions(merchant_id, status);
CREATE INDEX idx_transactions_merchant_external_ref ON transactions(merchant_id, external_reference)