-- Optional hosted probes. Replace PROJECT_REF with the same public reference
-- used in pilot.sql. Each request uses the existing Vault credential.
-- Start the observer about 45 seconds before a changing step (1, 4, 6 or 8).
-- The observer responds with 202 and logs the first event or timeout in the background.
select net.http_get(
  url := 'https://PROJECT_REF.supabase.co/functions/v1/hire-phase3a-observer',
  headers := jsonb_build_object('x-region','ap-south-1','authorization',
    'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='hire_phase3a_anon')),
  timeout_milliseconds := 15000
) as observer_request;

-- Optional single outbound control. Only fetches a public file owned by Hire.
select net.http_get(
  url := 'https://PROJECT_REF.supabase.co/functions/v1/hire-phase3a-outbound',
  headers := jsonb_build_object('x-region','ap-south-1','authorization',
    'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='hire_phase3a_anon')),
  timeout_milliseconds := 20000
) as outbound_request;
