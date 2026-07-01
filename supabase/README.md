# Supabase Edge Functions Setup

This folder contains Supabase Edge Functions for the Udemy Progress Tracker.

## 📧 Email Reminders Feature

The `send-reminders` function sends daily email reminders for your incomplete courses.

### Prerequisites

1. **Supabase CLI** installed
2. **Resend account** (free tier: 3,000 emails/month) - [Sign up here](https://resend.com)

---

## 🚀 Quick Setup

### Step 1: Install Supabase CLI

```bash
npm install -g supabase
```

### Step 2: Login and Link Project

```bash
# Login to Supabase
supabase login

# Link to your project (use your project ref)
supabase link --project-ref YOUR_PROJECT_REF
```

### Step 3: Get Your Resend API Key

1. Go to [resend.com](https://resend.com) and create a free account
2. Navigate to **API Keys** in your dashboard
3. Create a new API key and copy it

### Step 4: Set Environment Secrets

```bash
# Set your Resend API key
supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxx

# Set your email address for receiving reminders
supabase secrets set REMINDER_EMAIL=your@email.com
```

### Step 5: Deploy the Function

```bash
# Deploy the send-reminders function
supabase functions deploy send-reminders
```

### Step 6: Enable Cron Job in Supabase

Run this SQL in your **Supabase Dashboard → SQL Editor**:

```sql
-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Schedule daily reminder at 9:00 AM UTC
SELECT cron.schedule(
    'daily-course-reminder',
    '0 9 * * *',
    $$
    SELECT net.http_post(
        url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-reminders',
        headers := '{"Content-Type": "application/json", "Authorization": "Bearer YOUR_SERVICE_ROLE_KEY"}'::jsonb,
        body := '{}'::jsonb
    );
    $$
);
```

> ⚠️ Replace `YOUR_SERVICE_ROLE_KEY` with your actual service role key from:  
> **Supabase Dashboard → Settings → API → service_role key**

---

## 🧪 Test the Function

### Test via cURL

```bash
curl -X POST 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-reminders' \
  -H 'Authorization: Bearer YOUR_ANON_KEY' \
  -H 'Content-Type: application/json'
```

### Test Locally

```bash
# Start local Supabase
supabase start

# Serve functions locally
supabase functions serve send-reminders --env-file ./supabase/.env.local
```

Create a `.env.local` file in the `supabase` folder:

```env
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxx
REMINDER_EMAIL=your@email.com
```

---

## ⏰ Customize Schedule

The default schedule is **9:00 AM UTC daily**. To change it:

```sql
-- Unschedule existing job
SELECT cron.unschedule('daily-course-reminder');

-- Reschedule with new time (e.g., 2:00 PM UTC = 9 AM EST)
SELECT cron.schedule(
    'daily-course-reminder',
    '0 14 * * *',  -- Change this cron expression
    $$ ... $$
);
```

### Cron Expression Examples

| Expression | Description |
|------------|-------------|
| `0 9 * * *` | 9:00 AM UTC daily |
| `0 14 * * *` | 2:00 PM UTC daily |
| `0 7 * * 1-5` | 7:00 AM UTC weekdays only |
| `0 9 * * 1` | 9:00 AM UTC every Monday |

---

## 📊 Monitor Cron Jobs

```sql
-- View all scheduled jobs
SELECT * FROM cron.job;

-- View recent job runs
SELECT * FROM cron.job_run_details 
ORDER BY start_time DESC 
LIMIT 10;

-- Check if job ran successfully
SELECT jobid, runid, job_pid, status, return_message, start_time, end_time
FROM cron.job_run_details
WHERE jobid = (SELECT jobid FROM cron.job WHERE jobname = 'daily-course-reminder')
ORDER BY start_time DESC
LIMIT 5;
```

---

## 🔧 Troubleshooting

### Function not receiving requests?

1. Check if the function is deployed: `supabase functions list`
2. Verify secrets are set: `supabase secrets list`
3. Check function logs: **Supabase Dashboard → Edge Functions → send-reminders → Logs**

### Emails not being sent?

1. Verify your Resend API key is correct
2. Check if you've verified your email domain in Resend
3. For testing, use `onboarding@resend.dev` as the sender (works without domain verification)

### Cron job not running?

1. Make sure `pg_cron` extension is enabled
2. Check if the job exists: `SELECT * FROM cron.job;`
3. View job history: `SELECT * FROM cron.job_run_details ORDER BY start_time DESC LIMIT 5;`

---

## 📁 File Structure

```
supabase/
├── config.toml              # Supabase CLI config
├── README.md                # This file
└── functions/
    └── send-reminders/
        └── index.ts         # Email reminder function
```
