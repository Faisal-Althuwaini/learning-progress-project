# Faisal's Learning Hub

A personal Udemy course progress tracker with a fully Arabic dashboard, browser extension, streak tracking, GitHub-style learning heatmap, and push notification reminders.

![Dashboard Preview](./screenshots/dashboard-ar.png)
![Dashboard Mobile](./screenshots/mobile.png)

## Features

### Dashboard (Arabic UI)

- **Stats Overview** - Total courses, completed lectures, average progress, completed count
- **Streak Tracking** - Current streak, longest streak, and total active learning days
- **Learning Heatmap** - GitHub-style 53-week activity grid showing daily sync counts
- **Progress Charts** - Bar chart of course progress and doughnut chart for status distribution
- **Activity Feed** - Recently updated courses at a glance
- **Learning Summary** - Remaining lectures count with filterable status pills
- **Dark / Light Mode** - Tailwind-powered theming

### Browser Extension

- **Auto-Sync** - Detects lecture completion on `udemy.com/course/*/learn/*` and syncs automatically
- **Manual Sync** - One-click sync button in the popup
- **Quick Stats** - Shows totals (all courses, completed, in-progress, not started) without leaving Udemy
- **Arabic UI** - Popup and messages are fully in Arabic with Thmanyah font

### Notifications

- **Email Reminders** - Daily cron at 9 AM UTC via Supabase Edge Function + Resend
- **Push Notifications** - Firebase Cloud Messaging via a Supabase Edge Function

## Tech Stack

| Layer                  | Technology                                            |
| ---------------------- | ----------------------------------------------------- |
| **Frontend**           | Vue 3, Vite 7, Tailwind CSS 3, Pinia 3, Vue Router 4  |
| **Charts**             | Chart.js 4, vue-chartjs                               |
| **UI / Fonts**         | Heroicons, Thmanyah Sans (Arabic), vue-toastification |
| **Date handling**      | date-fns (with Arabic locale `arSA`)                  |
| **Database**           | Supabase (PostgreSQL) with RLS                        |
| **Push notifications** | Firebase Cloud Messaging                              |
| **Extension**          | Chrome Extension Manifest V3                          |
| **Edge Functions**     | Supabase Edge Functions (Deno), Resend                |
| **Hosting**            | Netlify (frontend), Supabase (DB + functions)         |

## Project Structure

```
udemy-progress/
├── frontend/                  # Vue 3 dashboard
│   └── src/
│       ├── components/
│       │   ├── common/        # LoadingSpinner, EmptyState, ErrorAlert, ConfirmDialog
│       │   ├── course/        # CourseCard, CourseProgress, SectionList, LectureList
│       │   ├── layout/        # Navbar, Sidebar
│       │   ├── settings/      # NotificationSettings
│       │   └── stats/         # StatsCard, ProgressChart, StatusChart,
│       │                        ActivityFeed, StreakCard, LearningHeatmap
│       ├── views/             # Dashboard, CourseList, CourseDetail, Stats, Settings
│       ├── stores/            # courseStore (Pinia) — streak & heatmap logic
│       └── services/          # api.js (Supabase), supabase.js, pushNotifications.js
├── extension/                 # Chrome Extension (Manifest V3)
│   ├── manifest.json
│   ├── content.js             # Scrapes Udemy course pages
│   ├── popup.html / popup.js  # Arabic popup UI
│   ├── supabase-config.js
│   └── env.js                 # Supabase credentials (gitignored — copy from env.example.js)
├── supabase/
│   ├── functions/
│   │   ├── send-reminders/           # Daily email reminder edge function
│   │   └── send-push-notifications/  # FCM push edge function
│   ├── push-notifications-schema.sql
│   └── README.md
└── supabase-schema.sql        # Full DB schema (tables, functions, cron)
```

## Database Schema

| Table          | Purpose                                                                                |
| -------------- | -------------------------------------------------------------------------------------- |
| `courses`      | One row per Udemy course                                                               |
| `sections`     | Course sections (cascade-deleted with course)                                          |
| `lectures`     | Individual lectures with completion status                                             |
| `activity_log` | One row per day; `syncs_count` increments on each sync — powers the heatmap and streak |

Key PL/pgSQL functions in `supabase-schema.sql`:

- `upsert_course(...)` — atomically saves/updates a course with all sections and lectures, and logs activity
- `get_stats()` — returns aggregate counts and averages

## Getting Started

### Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project
- A [Firebase](https://firebase.google.com) project (for push notifications)
- Chrome / Chromium (for the extension)

### 1. Clone

```bash
git clone https://github.com/Faisal-Althuwaini/learning-progress-hub.git
cd learning-progress-hub
```

### 2. Set Up Supabase

1. Create a new Supabase project
2. Run `supabase-schema.sql` in the SQL Editor (creates all tables, functions, and the cron job)
3. Copy your **Project URL** and **anon key** from Settings → API

### 3. Frontend

```bash
cd frontend
cp .env.example .env
```

Edit `.env` with your credentials:

```env
# Supabase (Settings → API)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

# Firebase (Firebase Console → Project Settings → General → Your apps)
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123

# Firebase VAPID Key (Firebase Console → Project Settings → Cloud Messaging → Web Push certificates)
VITE_FIREBASE_VAPID_KEY=your-vapid-key
```

Set up the Firebase service worker:

```bash
cp public/firebase-messaging-sw.example.js public/firebase-messaging-sw.js
```

Edit `public/firebase-messaging-sw.js` and fill in the same Firebase config values.

Install and run:

```bash
npm install
npm run dev
```

### 4. Chrome Extension

```bash
cd extension
cp env.example.js env.js
```

Edit `env.js` with your Supabase credentials:

```javascript
const ENV = {
  SUPABASE_URL: "https://your-project.supabase.co",
  SUPABASE_ANON_KEY: "your-anon-key",
};
```

If you deploy the dashboard to your own URL, update the link in `popup.js`:

```javascript
chrome.tabs.create({ url: 'https://your-deployed-url.netlify.app' })
```

Load the extension in Chrome:

1. Navigate to `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `extension/` folder
4. Go to any `udemy.com/course/.../learn/...` page and click the extension icon to sync

### 5. Email & Push Notifications (Optional)

See [supabase/README.md](./supabase/README.md) for deploying the Supabase edge functions and wiring up Resend (email reminders) and Firebase (push notifications).

For push notifications specifically, see [PUSH_NOTIFICATIONS_SETUP.md](./PUSH_NOTIFICATIONS_SETUP.md) for the setup walkthrough and [HOW_PUSH_NOTIFICATIONS_WORK.md](./HOW_PUSH_NOTIFICATIONS_WORK.md) for how the FCM + Supabase Edge Function flow works.

## License

MIT — see [LICENSE](LICENSE).

---

<p align="center">
  Made by <a href="https://github.com/Faisal-Althuwaini">Faisal Althuwaini</a>
</p>
