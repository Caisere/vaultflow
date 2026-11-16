BEGIN; 

ALTER TABLE webhook_deliveries
RENAME COLUMN event_id TO outbox_event_id;

ALTER TABLE webhook_deliveries
RENAME COLUMN next_attemp_at TO next_attempt_at;

ALTER TABLE webhook_deliveries
ADD CONSTRAINT webhook_deliveries_outbox_event_id_fkey
FOREIGN KEY (outbox_event_id)
REFERENCES outbox_events(id);

ALTER TABLE webhook_deliveries
ADD CONSTRAINT webhook_deliveries_outbox_event_endpoint_key
UNIQUE(outbox_event_id, endpoint_id);

COMMIT; 