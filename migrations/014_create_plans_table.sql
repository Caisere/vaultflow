CREATE TABLE plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid()

  name VARCHAR(100) NOT NULL UNIQUE,

  requests_per_second INT NOT NULL,
  monthly_request_limits BIGINT NOT NULL,
  
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
)