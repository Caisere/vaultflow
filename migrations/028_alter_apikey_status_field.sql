ALTER TABLE api_keys
DROP CONSTRAINT IF EXISTS api_keys_status_check;

ALTER TABLE api_keys
ADD CONSTRAINT api_keys_status_check 
CHECK(status IN ('ACTIVE', 'INACTIVE', 'REVOKED', 'ROTATED'));