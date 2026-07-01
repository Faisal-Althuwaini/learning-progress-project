# How Push Notifications Work - Complete Guide

This document explains how push notifications work in your Learning Hub app, especially for websites added to iPhone home screen (PWA).

---

## Table of Contents

1. [What is PWA?](#what-is-pwa)
2. [What are Push Notifications?](#what-are-push-notifications)
3. [The Big Picture](#the-big-picture)
4. [How it Works Step-by-Step](#how-it-works-step-by-step)
5. [iPhone Specific Behavior](#iphone-specific-behavior)
6. [Code Components Explained](#code-components-explained)
7. [The Complete Flow](#the-complete-flow)

---

## What is PWA?

**PWA = Progressive Web App**

Think of it as a **website that acts like a native app**.

### Normal Website vs PWA

**Normal Website:**
- Opens in Safari/Chrome browser
- Has browser address bar
- Can't send push notifications on iPhone
- No home screen icon
- Requires internet connection always

**PWA (Progressive Web App):**
- Opens in **full screen** (no browser bar)
- Has its own icon on home screen
- **CAN send push notifications** (on iPhone too!)
- Works offline (can cache data)
- Feels like a real app

### How to Make a Website into PWA?

You need two things:

1. **`manifest.json`** - Tells the phone "this is an app"
   ```json
   {
     "name": "Learning Hub",
     "short_name": "LearningHub",
     "display": "standalone",  // This makes it full screen!
     "icons": [...],
     "start_url": "/"
   }
   ```

2. **Service Worker** - A background script that runs even when app is closed
   - Your file: `firebase-messaging-sw.js`
   - Handles notifications, caching, offline mode

### On iPhone: Add to Home Screen

When user adds your website to home screen:
1. Open website in Safari
2. Tap Share button (square with arrow)
3. Tap "Add to Home Screen"
4. Now it's a PWA! Has an icon, opens full screen

**Important:** On iPhone, push notifications ONLY work in PWA mode. If you open the website in Safari normally, no notifications.

---

## What are Push Notifications?

Push notifications are messages that **pop up on your screen** even when the app is closed.

### Types of Notifications

1. **Local Notification** - Created by your own device
   - Example: Phone alarm, reminder
   - No internet needed

2. **Push Notification** - Sent from a server
   - Example: WhatsApp message, email alert
   - Requires internet + special service

### Your Code Uses: Firebase Cloud Messaging (FCM)

**FCM = Firebase Cloud Messaging**

Think of FCM as a **postal service** for notifications:
- Your server = Sender (writes letter)
- FCM = Post office (delivers letter)
- User's device = Receiver (gets letter)

**Why FCM?**
- Free forever (no limits)
- Works on iPhone, Android, Desktop
- Handles all the complicated delivery stuff
- Very reliable (Google's infrastructure)

---

## The Big Picture

Here's how all the pieces fit together:

```
┌─────────────────┐
│   Your Phone    │
│  (PWA Installed)│
│                 │
│  📱 Learning Hub │ ← Shows notification
└────────┬────────┘
         │
         │ 1. Gets unique token
         │ 2. Sends token to your database
         │
┌────────▼────────────────────────────────────┐
│          Your Database (Supabase)            │
│                                              │
│  Table: push_subscriptions                  │
│  ┌─────────────────────────────────────┐   │
│  │ device_id  │  fcm_token  │ is_active│   │
│  │ abc-123    │  eXyZ...    │   true   │   │
│  │ def-456    │  aBcD...    │   true   │   │
│  └─────────────────────────────────────┘   │
└────────┬────────────────────────────────────┘
         │
         │ 3. Scheduled job runs daily at 9 AM
         │
┌────────▼────────────────────────────────────┐
│     Supabase Edge Function                  │
│     (send-push-notifications)               │
│                                              │
│  1. Reads all active tokens                 │
│  2. Gets your course progress               │
│  3. Creates motivational message            │
│  4. Sends to FCM                            │
└────────┬────────────────────────────────────┘
         │
         │ 4. Forwards message
         │
┌────────▼────────────────────────────────────┐
│   Firebase Cloud Messaging (FCM)            │
│   Google's Notification Server              │
│                                              │
│   Routes to correct device                  │
└────────┬────────────────────────────────────┘
         │
         │ 5. Delivers notification
         │
┌────────▼────────────────────────────────────┐
│   Service Worker                            │
│   (firebase-messaging-sw.js)                │
│                                              │
│   Receives notification in background       │
│   Shows it on screen                        │
└─────────────────────────────────────────────┘
         │
         │ 6. User sees popup!
         │
         📱 "Just 1 lecture left! 🚀"
```

---

## How it Works Step-by-Step

### Step 1: User Enables Notifications (One-Time Setup)

**What happens when user clicks "Enable Notifications" in Settings:**

1. **Permission Request**
   ```javascript
   // File: src/services/pushNotifications.js
   const permission = await Notification.requestPermission()
   ```
   - Browser/iPhone shows popup: "Allow notifications?"
   - User clicks "Allow"

2. **Register Service Worker**
   ```javascript
   // Registers firebase-messaging-sw.js
   const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js')
   ```
   - Service worker = background script that can receive notifications
   - Runs even when app is closed

3. **Get Unique FCM Token**
   ```javascript
   // This token is like a postal address for your device
   const token = await getToken(messaging, {
     vapidKey: VAPID_KEY,
     serviceWorkerRegistration: registration
   })
   ```
   - FCM creates a **unique token** for this device
   - Token looks like: `eXyZ1234aBcD5678...` (long random string)
   - Think of it as your device's "mailing address"

4. **Save Token to Database**
   ```javascript
   await supabase
     .from('push_subscriptions')
     .upsert({
       device_id: getDeviceId(),  // Unique ID for this browser
       fcm_token: token,
       is_active: true
     })
   ```
   - Stores token in Supabase database
   - Now your server knows where to send notifications

**Result:** Your device is registered and ready to receive notifications!

---

### Step 2: Scheduled Notification (Happens Daily at 9 AM)

**What happens every day at 9 AM automatically:**

1. **Supabase Cron Job Triggers**
   ```sql
   SELECT cron.schedule(
     'daily-push-notifications',
     '0 9 * * *',  -- 9 AM UTC every day
     $$
     SELECT net.http_post(
       url := 'https://your-project.supabase.co/functions/v1/send-push-notifications',
       ...
     );
     $$
   );
   ```
   - Cron = scheduled task (like alarm clock)
   - Automatically calls your edge function

2. **Edge Function Runs**

   **File:** `supabase/functions/send-push-notifications/index.ts`

   a. **Get All Active Devices**
   ```typescript
   const { data: subscriptions } = await supabase
     .from('push_subscriptions')
     .select('*')
     .eq('is_active', true)
   ```
   - Fetches all devices that have notifications enabled

   b. **Get Course Progress**
   ```typescript
   const { data: courses } = await supabase
     .from('courses')
     .select('title, completed_lectures, total_lectures, progress_percentage')
     .lt('progress_percentage', 100)  // Not completed
     .order('progress_percentage', { ascending: false })
     .limit(1)  // Get most progressed course
   ```
   - Finds your most-progressed incomplete course

   c. **Create Motivational Message**
   ```typescript
   function getMotivationalMessage(course) {
     const remaining = course.total_lectures - course.completed_lectures

     if (remaining === 1) {
       return {
         title: "Just 1 lecture left! 🚀",
         body: `You're so close to finishing "${course.title}"!`
       }
     } else if (remaining <= 3) {
       return {
         title: `${remaining} lectures to go! 💪`,
         body: `Almost there! "${course.title}" is waiting.`
       }
     }
     // ... more cases
   }
   ```
   - Creates personalized message based on your progress

   d. **Get FCM Access Token**
   ```typescript
   const accessToken = await getAccessToken({
     client_email: fcmClientEmail,
     private_key: fcmPrivateKey
   })
   ```
   - Authenticates with Firebase using service account
   - Like logging in to FCM

   e. **Send to FCM for Each Device**
   ```typescript
   for (const sub of subscriptions) {
     await sendFcmNotification(
       sub.fcm_token,      // Device address
       notification.title,  // "Just 1 lecture left! 🚀"
       notification.body,   // "You're so close..."
       accessToken,
       projectId
     )
   }
   ```

3. **FCM Delivers to Device**
   - FCM (Google's servers) receives the notification
   - Routes it to the correct device using the token
   - Handles all the complicated network stuff
   - Works even if device is in sleep mode

---

### Step 3: Device Receives Notification

**What happens on your phone:**

1. **Service Worker Wakes Up**

   **File:** `public/firebase-messaging-sw.js`

   ```javascript
   messaging.onBackgroundMessage((payload) => {
     console.log('Background message received:', payload)

     const notificationTitle = payload.data.title
     const notificationBody = payload.data.body

     const notificationOptions = {
       body: notificationBody,
       icon: '/favicon.svg',
       badge: '/favicon.svg',
       vibrate: [100, 50, 100],
       actions: [
         { action: 'open', title: 'View Progress' },
         { action: 'dismiss', title: 'Later' }
       ]
     }

     // Show the notification!
     return self.registration.showNotification(notificationTitle, notificationOptions)
   })
   ```

   - Service worker receives the message from FCM
   - Even if app is closed, service worker can run
   - Displays the notification popup

2. **User Sees Notification**
   ```
   ┌─────────────────────────────────────┐
   │  🚀                                  │
   │  Just 1 lecture left!                │
   │  You're so close to finishing        │
   │  "Advanced React Patterns"!          │
   │                                      │
   │  [View Progress]  [Later]            │
   └─────────────────────────────────────┘
   ```

3. **User Clicks Notification**
   ```javascript
   self.addEventListener('notificationclick', (event) => {
     event.notification.close()

     // Open or focus the app
     clients.openWindow('/')
   })
   ```
   - Closes notification
   - Opens your app (or focuses if already open)
   - Takes user to homepage

---

## iPhone Specific Behavior

### Why iPhone is Special?

**Apple's Restrictions:**
- Safari (iOS) didn't support web push notifications until iOS 16.4
- Even now, notifications ONLY work in PWA mode
- Must be added to home screen

### Requirements for iPhone Push Notifications

1. **iOS Version:** 16.4 or later
2. **Must be PWA:** Added to home screen via Safari
3. **Must open from home screen:** Not from Safari browser

### Detection Code

**File:** `src/services/pushNotifications.js`

```javascript
// Check if it's iOS
export function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
}

// Check if running as PWA
export function isPWA() {
  // Check if in standalone mode (full screen, no browser bar)
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches
  const isIOSPWA = window.navigator.standalone === true
  return isStandalone || isIOSPWA
}

// Check iOS version
export function isIOSVersionSupported() {
  if (!isIOS()) return true

  const match = navigator.userAgent.match(/OS (\d+)_(\d+)/)
  if (match) {
    const major = parseInt(match[1], 10)
    const minor = parseInt(match[2], 10)
    return major > 16 || (major === 16 && minor >= 4)
  }
  return false
}
```

### User Flow on iPhone

1. **User opens website in Safari**
   ```
   🌐 Safari Browser
   ┌─────────────────────────────────────┐
   │ 🔒 yourdomain.com           [...]   │ ← Address bar visible
   │                                      │
   │         Learning Hub                 │
   │                                      │
   └─────────────────────────────────────┘
   ```
   - Has Safari address bar
   - NOT a PWA yet
   - Push notifications won't work

2. **User taps Share → Add to Home Screen**
   ```
   📱 Home Screen
   ┌──────┐ ┌──────┐ ┌──────┐
   │ 📧   │ │ 📷   │ │ 📚   │ ← New icon appears!
   │ Mail │ │Camera│ │Learn │
   └──────┘ └──────┘ └──────┘
   ```

3. **User opens from home screen icon**
   ```
   📚 Learning Hub (Full Screen)
   ┌─────────────────────────────────────┐
   │                                      │ ← No address bar!
   │         Learning Hub                 │
   │                                      │
   │     [Enable Notifications]           │
   │                                      │
   └─────────────────────────────────────┘
   ```
   - Opens in full screen (standalone mode)
   - `isPWA()` returns `true`
   - Now push notifications can work!

4. **Your code detects PWA mode**
   ```javascript
   // File: src/components/settings/NotificationSettings.vue

   if (status.value.isIOS && !status.value.isPWA) {
     // Show warning message
     return 'On iPhone/iPad, you need to add this app to your home screen first.'
   }
   ```

---

## Code Components Explained

### 1. Frontend Service (`pushNotifications.js`)

**Location:** `src/services/pushNotifications.js`

**Purpose:** Handle all push notification operations in the browser

**Key Functions:**

| Function | What It Does |
|----------|-------------|
| `isPushSupported()` | Checks if browser supports notifications |
| `isPWA()` | Checks if running as PWA (needed for iOS) |
| `subscribeToPush()` | Gets FCM token and saves to database |
| `unsubscribeFromPush()` | Disables notifications |
| `getCurrentSubscription()` | Checks if device is registered |
| `onForegroundMessage()` | Handles notifications when app is open |

**Firebase Initialization:**
```javascript
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  // ... other config
}

const app = initializeApp(firebaseConfig)
const messaging = getMessaging(app)
```

---

### 2. Service Worker (`firebase-messaging-sw.js`)

**Location:** `public/firebase-messaging-sw.js`

**Purpose:** Background script that receives notifications when app is closed

**Key Parts:**

1. **Imports Firebase Scripts**
   ```javascript
   importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js')
   importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js')
   ```

2. **Handles Background Messages**
   ```javascript
   messaging.onBackgroundMessage((payload) => {
     // App is closed or in background
     const data = payload.data
     self.registration.showNotification(data.title, {
       body: data.body,
       icon: '/favicon.svg',
       actions: [
         { action: 'open', title: 'View Progress' },
         { action: 'dismiss', title: 'Later' }
       ]
     })
   })
   ```

3. **Handles Notification Clicks**
   ```javascript
   self.addEventListener('notificationclick', (event) => {
     event.notification.close()
     clients.openWindow('/') // Open the app
   })
   ```

---

### 3. Settings Component (`NotificationSettings.vue`)

**Location:** `src/components/settings/NotificationSettings.vue`

**Purpose:** User interface for managing notifications

**UI Elements:**

1. **Status Badge**
   - Shows: Enabled, Disabled, or Blocked
   - Green = working, Yellow = off, Red = blocked

2. **Warning Messages**
   ```javascript
   if (!status.value.supported) {
     return 'Push notifications are not supported on this browser.'
   }

   if (status.value.isIOS && !status.value.isPWA) {
     return 'You need to add this app to your home screen first.'
   }

   if (status.value.permission === 'denied') {
     return 'Notifications are blocked. Enable them in settings.'
   }
   ```

3. **Toggle Switch**
   - Turns notifications on/off
   - Calls `subscribeToPush()` or `unsubscribeFromPush()`

4. **Test Button**
   - Sends a local notification immediately
   - Useful for testing

---

### 4. Edge Function (`send-push-notifications`)

**Location:** `supabase/functions/send-push-notifications/index.ts`

**Purpose:** Server-side function that sends notifications via FCM

**Flow:**

```typescript
1. Get Firebase credentials from environment
   ↓
2. Generate OAuth access token
   ↓
3. Fetch active subscriptions from database
   ↓
4. Fetch user's course progress
   ↓
5. Generate motivational message
   ↓
6. For each subscription:
   - Send notification via FCM V1 API
   - If token invalid, mark as inactive
   ↓
7. Return results (sent count, failed count)
```

**FCM API Call:**
```typescript
const url = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`

const message = {
  message: {
    token: fcm_token,  // Device address
    notification: {
      title: "Just 1 lecture left! 🚀",
      body: "You're so close!"
    },
    webpush: {
      notification: {
        icon: '/favicon.svg',
        badge: '/favicon.svg'
      }
    }
  }
}

await fetch(url, {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${accessToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify(message)
})
```

---

### 5. Database Table (`push_subscriptions`)

**Purpose:** Stores FCM tokens for all registered devices

**Schema:**
```sql
CREATE TABLE push_subscriptions (
  id              BIGSERIAL PRIMARY KEY,
  device_id       VARCHAR(255) UNIQUE,  -- Browser unique ID
  fcm_token       TEXT,                 -- FCM token for this device
  user_agent      TEXT,                 -- Browser info
  is_active       BOOLEAN DEFAULT TRUE, -- Can we send to this device?
  created_at      TIMESTAMPTZ,
  updated_at      TIMESTAMPTZ
);
```

**Example Data:**
| device_id | fcm_token | is_active |
|-----------|-----------|-----------|
| abc-123-xyz | eXyZ1234aBcD... | true |
| def-456-uvw | qWeR5678tYuI... | true |

---

## The Complete Flow

### Scenario: New User Enables Notifications on iPhone

**Day 1 - Setup:**

```
1. User opens website in Safari
   ↓
2. User taps Share → Add to Home Screen
   ↓
3. User opens app from home screen icon
   ↓
4. App detects: iOS ✓, PWA ✓, Version 16.4+ ✓
   ↓
5. User goes to Settings → Push Notifications
   ↓
6. User clicks "Enable Notifications" toggle
   ↓
7. iPhone shows: "Learning Hub Would Like to Send You Notifications"
   ↓
8. User clicks "Allow"
   ↓
9. Browser requests FCM token from Firebase
   Firebase generates: "eXyZ1234aBcD5678..."
   ↓
10. App saves to Supabase:
    {
      device_id: "abc-123-xyz",
      fcm_token: "eXyZ1234aBcD5678...",
      is_active: true
    }
   ↓
11. Success! ✅ Device registered
```

**Day 2 - 9 AM UTC:**

```
1. Supabase cron job triggers at 9:00 AM
   ↓
2. Calls: send-push-notifications function
   ↓
3. Function queries database:
   - Finds device "abc-123-xyz" with token
   - Finds user's course: "React - 90% complete (2 lectures left)"
   ↓
4. Function generates message:
   title: "2 lectures to go! 💪"
   body: "Almost there! \"Advanced React\" is waiting."
   ↓
5. Function authenticates with Firebase
   - Creates JWT signed with private key
   - Gets OAuth access token
   ↓
6. Function calls FCM API:
   POST https://fcm.googleapis.com/v1/projects/your-project-id/messages:send
   {
     "message": {
       "token": "eXyZ1234aBcD5678...",
       "notification": {
         "title": "2 lectures to go! 💪",
         "body": "Almost there! \"Advanced React\" is waiting."
       }
     }
   }
   ↓
7. FCM routes notification to device
   ↓
8. iPhone receives notification (even if app closed!)
   ↓
9. Service Worker wakes up:
   - Receives payload from FCM
   - Shows notification popup
   ↓
10. User sees notification:
    ┌─────────────────────────────┐
    │  💪                          │
    │  2 lectures to go!           │
    │  Almost there! "Advanced     │
    │  React" is waiting.          │
    │  [View Progress]  [Later]    │
    └─────────────────────────────┘
   ↓
11. User taps notification
    ↓
12. App opens to homepage
```

---

## Key Concepts Summary

### What is FCM Token?

**FCM Token = Postal Address for Your Device**

- Unique long string (about 150+ characters)
- Generated by Firebase when you subscribe
- Example: `eXyZ1234aBcD5678fGhI9012jKlM3456nOpQ7890...`
- Used to route notifications to correct device
- Changes if you uninstall/reinstall or clear browser data

### What is Service Worker?

**Service Worker = Background Helper**

- JavaScript file that runs in background
- Can run even when app/tab is closed
- Lives between your app and the network
- Handles push notifications, offline caching
- Registered once, stays active

### What is VAPID Key?

**VAPID = Voluntary Application Server Identification**

- Public key used to identify your application
- Like a signature that proves "this notification is from Learning Hub"
- Prevents other apps from sending notifications pretending to be you
- Generated in Firebase Console

### What is OAuth Access Token?

**OAuth Token = Temporary Password**

- Used to authenticate with FCM API
- Generated using Firebase service account private key
- Expires after 1 hour
- Your edge function creates a new one each time it runs

---

## Why This Architecture?

### Why Not Send Direct from Browser?

**Bad Approach:** Browser → FCM
- Requires private key in frontend code
- Anyone can steal key and send spam notifications
- Security risk!

**Good Approach:** Browser → Database → Server → FCM
- Private keys stay on secure server
- Can verify user's course data
- Can personalize messages
- Can schedule notifications
- Secure!

### Why Firebase?

**Alternatives:** OneSignal, Pusher, Custom server

**Why FCM?**
- ✅ Free forever (no limits)
- ✅ Works on iOS 16.4+ PWA
- ✅ Google's reliable infrastructure
- ✅ Simple API
- ✅ No credit card needed

---

## Troubleshooting

### "Notifications not working on iPhone"

**Checklist:**
1. iOS version 16.4 or later?
2. Added to home screen?
3. Opened from home screen (not Safari)?
4. Granted permission when asked?
5. Check Settings app → Learning Hub → Notifications enabled?

### "Permission denied"

**What happened:** User clicked "Don't Allow"

**How to fix:**
1. iPhone: Settings app → Safari → Notifications → Allow for this site
2. Android: Site settings → Notifications → Allow

### "No notifications received"

**Debug steps:**
1. Check database: `SELECT * FROM push_subscriptions WHERE is_active = true`
2. Check Edge Function logs in Supabase Dashboard
3. Test manually: Click "Send Test Notification" button
4. Check browser console for errors

---

## Summary

**Push Notifications = 5 Simple Steps**

1. **User subscribes** → Gets FCM token → Saves to database
2. **Cron runs daily** → Triggers edge function at 9 AM
3. **Edge function** → Fetches tokens → Creates message → Calls FCM API
4. **FCM delivers** → Routes to device → Wakes service worker
5. **Service worker** → Shows popup → User sees notification

**iPhone Requirements:**
- iOS 16.4+
- Add to home screen (PWA)
- Open from home screen icon

**Key Technologies:**
- **PWA** = Website that acts like an app
- **Service Worker** = Background script
- **FCM** = Google's notification delivery service
- **Supabase** = Database + scheduled jobs + edge functions

**Files Involved:**
- `pushNotifications.js` - Frontend logic
- `firebase-messaging-sw.js` - Background handler
- `NotificationSettings.vue` - UI
- `send-push-notifications/index.ts` - Server sender
- `push_subscriptions` - Database table

---

## Next Steps

1. **Test it yourself:**
   - Add app to iPhone home screen
   - Enable notifications in Settings
   - Click "Send Test Notification"

2. **Customize:**
   - Change notification time in cron schedule
   - Edit motivational messages in edge function
   - Change notification icon/badge

3. **Monitor:**
   - Check Supabase Edge Function logs
   - View `push_subscriptions` table
   - Test with different devices

4. **Learn more:**
   - [PWA Documentation](https://web.dev/progressive-web-apps/)
   - [Firebase Cloud Messaging](https://firebase.google.com/docs/cloud-messaging)
   - [iOS PWA Guide](https://web.dev/learn/pwa/ios/)

---

**Made with ❤️ for Learning Hub**
