# Push Notifications Setup Guide (Firebase Cloud Messaging)

This guide explains how to set up push notifications using Firebase Cloud Messaging (FCM).

## Overview

Push notifications work on:
- **iOS 16.4+** (Safari PWA - must be added to home screen)
- **Android** (Chrome, Firefox, Edge)
- **Desktop** (Chrome, Firefox, Edge, Safari 16+)

**Cost: 100% FREE** - Firebase Cloud Messaging has no limits.

---

## Step 1: Firebase Setup

You need:
- A Firebase project (create one at [console.firebase.google.com](https://console.firebase.google.com))
- Your **Project ID** (Project Settings → General)
- Your **VAPID Key** (Project Settings → Cloud Messaging → Web Push certificates → Generate key pair)
- A **Service Account JSON** (Project Settings → Service Accounts → Generate new private key)

---

## Step 2: Frontend Environment Variables

Create `frontend/.env`:

```env
# Supabase
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Firebase (Firebase Console → Project Settings → General → Your apps)
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
VITE_FIREBASE_APP_ID=your-app-id

# Firebase VAPID Key (Project Settings → Cloud Messaging → Web Push certificates)
VITE_FIREBASE_VAPID_KEY=your-vapid-key
```

---

## Step 3: Supabase Edge Function Secrets

Add these secrets in **Supabase Dashboard → Settings → Edge Functions → Secrets**:

| Secret Name | Value |
|-------------|-------|
| `FCM_PROJECT_ID` | Your Firebase project ID |
| `FCM_CLIENT_EMAIL` | The `client_email` field from your Service Account JSON |
| `FCM_PRIVATE_KEY` | The private key from your Service Account JSON (the long string starting with `-----BEGIN PRIVATE KEY-----`) |

**Important:** When adding `FCM_PRIVATE_KEY`, paste the entire key including the `-----BEGIN PRIVATE KEY-----` and `-----END PRIVATE KEY-----` parts.

---

## Step 4: Database Setup

Run this SQL in **Supabase Dashboard → SQL Editor**:

```sql
-- Create push_subscriptions table
CREATE TABLE IF NOT EXISTS push_subscriptions (
    id BIGSERIAL PRIMARY KEY,
    device_id VARCHAR(255) NOT NULL UNIQUE,
    fcm_token TEXT NOT NULL,
    user_agent TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for active subscriptions
CREATE INDEX IF NOT EXISTS idx_push_subscriptions_active 
    ON push_subscriptions(is_active) WHERE is_active = TRUE;

-- Enable RLS
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;

-- Allow all operations (adjust for your auth setup)
CREATE POLICY "Allow all on push_subscriptions"
    ON push_subscriptions FOR ALL
    USING (true) WITH CHECK (true);
```

---

## Step 5: Create Edge Function

In **Supabase Dashboard → Edge Functions**:

1. Click "Create a new function"
2. Name it: `send-push-notifications`
3. Copy the code from `supabase/functions/send-push-notifications/index.ts`
4. Deploy

---

## Step 6: Schedule Daily Notifications (pg_cron)

Run this SQL to schedule notifications at 9 AM UTC daily:

```sql
-- Make sure extensions are enabled
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule daily push notifications
SELECT cron.schedule(
    'daily-push-notifications',
    '0 9 * * *',  -- 9 AM UTC daily
    $$
    SELECT net.http_post(
        url := 'https://YOUR_PROJECT.supabase.co/functions/v1/send-push-notifications',
        headers := jsonb_build_object(
            'Content-Type', 'application/json',
            'Authorization', 'Bearer YOUR_SERVICE_ROLE_KEY'
        ),
        body := '{}'::jsonb
    );
    $$
);
```

Replace:
- `YOUR_PROJECT` with your Supabase project ID
- `YOUR_SERVICE_ROLE_KEY` with your service role key

---

## Step 7: Deploy Frontend

```bash
cd frontend
npm install
npm run build
# Deploy to Netlify or your host
```

---

## Step 8: Test

1. Open your app in browser
2. Go to **Settings**
3. Enable push notifications
4. Click "Send Test Notification"
5. You should see a notification!

### Test Edge Function:

```bash
curl -X POST \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  "https://YOUR_PROJECT.supabase.co/functions/v1/send-push-notifications"
```

---

## iOS Setup

### Requirements
- iOS 16.4 or later
- Safari browser
- App added to home screen

### Steps
1. Open app in Safari
2. Tap Share button → "Add to Home Screen"
3. Open app FROM HOME SCREEN (not Safari)
4. Go to Settings → Enable notifications
5. Grant permission

---

## Troubleshooting

### "Firebase not configured"
- Check all `VITE_FIREBASE_*` variables are set in `.env`
- Rebuild and redeploy frontend

### "Permission denied"
- On iOS: Must open from home screen (PWA mode)
- Check browser settings → Site permissions

### "Edge function error"
- Check Supabase Dashboard → Edge Functions → Logs
- Verify all secrets are set correctly
- Make sure `FCM_PRIVATE_KEY` includes the full PEM format

### "No notifications received"
- Check `push_subscriptions` table has active entries
- Test the edge function manually with curl
- Check browser console for errors

---

## Customize Notification Time

Edit the cron schedule:

```sql
-- Unschedule existing
SELECT cron.unschedule('daily-push-notifications');

-- Schedule at different time (e.g., 2 PM UTC)
SELECT cron.schedule(
    'daily-push-notifications',
    '0 14 * * *',  -- 2 PM UTC
    $$ ... $$
);
```

Common cron patterns:
- `0 9 * * *` = 9 AM UTC daily
- `0 14 * * *` = 2 PM UTC daily  
- `0 9 * * 1-5` = 9 AM UTC weekdays only
- `0 9,18 * * *` = 9 AM and 6 PM UTC

---

## Security Note

**Never commit your Firebase private key.** It is stored securely as a Supabase Edge Function secret (`FCM_PRIVATE_KEY`) and never touches the codebase. If you ever accidentally expose it, go to Firebase Console → Project Settings → Service Accounts, generate a new private key, and update the secret in Supabase.
