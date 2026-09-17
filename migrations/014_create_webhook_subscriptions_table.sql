CREATE TABLE webhookd_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  webhook_endpoints_id UUID NOT NULL 
    REFERENCES webhook_endpoints(id) ON DELETE CASCADE,
  
  event_type VARCHAR(100) NOT NULL, 

  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  UNIQUE(webhook_endpoints_id, event_type)
)

