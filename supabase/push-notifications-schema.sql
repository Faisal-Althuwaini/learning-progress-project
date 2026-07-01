-- ============================================
-- Push Notifications Schema (Firebase Cloud Messaging)
-- Run this in Supabase SQL Editor
-- ============================================

-- ============================================
-- PUSH SUBSCRIPTIONS TABLE
-- Stores FCM tokens for each device
-- ============================================
CREATE TABLE IF NOT EXISTS push_subscriptions (
    id BIGSERIAL PRIMARY KEY,
    
    -- Unique device identifier
    device_id VARCHAR(255) NOT NULL UNIQUE,
    
    -- Firebase Cloud Messaging token
    fcm_token TEXT NOT NULL,
    
    -- Device info for debugging
    user_agent TEXT,
    
    -- Whether this subscription is active
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    
    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- INDEXES
-- ============================================
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_device_id 
    ON push_subscriptions(device_id);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_active 
    ON push_subscriptions(is_active) 
    WHERE is_active = TRUE;

-- ============================================
-- AUTO-UPDATE TIMESTAMP TRIGGER
-- ============================================
CREATE OR REPLACE FUNCTION update_push_subscriptions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_push_subscriptions_updated_at ON push_subscriptions;
CREATE TRIGGER trigger_push_subscriptions_updated_at
    BEFORE UPDATE ON push_subscriptions
    FOR EACH ROW
    EXECUTE FUNCTION update_push_subscriptions_updated_at();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Allow all operations (no auth in this app)
CREATE POLICY "Allow all on push_subscriptions"
    ON push_subscriptions FOR ALL
    USING (true) WITH CHECK (true);

-- ============================================
-- SCHEDULE DAILY PUSH NOTIFICATIONS
-- Using pg_cron (same as your email reminders)
-- 
-- Run this AFTER deploying the edge function
-- Adjust the time as needed (cron format)
-- ============================================

-- First, make sure pg_cron and pg_net are enabled
-- CREATE EXTENSION IF NOT EXISTS pg_cron;
-- CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule daily at 9 AM UTC
-- Uncomment and run after setting up the edge function:

/*
SELECT cron.schedule(
    'daily-push-notifications',
    '0 9 * * *',
    $$
    SELECT net.http_post(
        url := 'YOUR_SUPABASE_URL/functions/v1/send-push-notifications',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer YOUR_SERVICE_ROLE_KEY'
        ),
        body := '{}'::jsonb
    );
    $$
);
*/

-- ============================================
-- USEFUL QUERIES
-- ============================================

-- View all active subscriptions:
-- SELECT * FROM push_subscriptions WHERE is_active = TRUE;

-- Count subscriptions:
-- SELECT COUNT(*) as total, SUM(CASE WHEN is_active THEN 1 ELSE 0 END) as active FROM push_subscriptions;

-- View scheduled jobs:
-- SELECT * FROM cron.job;

-- Unschedule job:
-- SELECT cron.unschedule('daily-push-notifications');
