// ============================================
// FIREBASE SERVICE WORKER — SETUP INSTRUCTIONS
// 1. Copy this file: cp firebase-messaging-sw.example.js firebase-messaging-sw.js
// 2. Fill in your Firebase project config below
//    (Firebase Console → Project Settings → General → Your apps)
// 3. The real firebase-messaging-sw.js is gitignored — never commit it
// ============================================

// Import Firebase scripts for push notifications
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js')
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js')

// ============================================
// FIREBASE CONFIGURATION — fill in your values
// ============================================
firebase.initializeApp({
  apiKey: "YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
})

const messaging = firebase.messaging()

// ============================================
// PWA CACHE CONFIGURATION
// ============================================
const CACHE_VERSION = 'v1'
const CACHE_NAME = `learning-hub-${CACHE_VERSION}`

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/favicon.svg',
  '/manifest.json'
]

// ============================================
// INSTALL - Cache assets
// ============================================
self.addEventListener('install', (event) => {
  console.log('[SW] Installing...')
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting())
  )
})

// ============================================
// ACTIVATE - Clean old caches
// ============================================
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...')
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  )
})

// ============================================
// FETCH - Network first, cache fallback
// ============================================
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  if (!event.request.url.startsWith('http')) return
  if (event.request.url.includes('supabase.co')) return
  if (event.request.url.includes('googleapis.com')) return

  event.respondWith(
    fetch(event.request)
      .then(response => {
        const clone = response.clone()
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone))
        return response
      })
      .catch(() => caches.match(event.request))
  )
})

// ============================================
// PUSH NOTIFICATIONS - Background handler with deduplication
// ============================================
messaging.onBackgroundMessage((payload) => {
  console.log('[SW] Background message received:', payload)

  const data = payload.data || {}
  const notificationTitle = data.title || 'Learning Hub'
  const notificationBody = data.body || 'You have courses waiting!'

  const notificationOptions = {
    body: notificationBody,
    icon: data.icon || '/favicon.svg',
    badge: data.badge || '/favicon.svg',
    tag: 'course-reminder',
    renotify: false,
    requireInteraction: false,
    vibrate: [100, 50, 100],
    data: {
      url: data.link || '/',
      ...data
    },
    actions: [
      { action: 'open', title: 'View Progress' },
      { action: 'dismiss', title: 'Later' }
    ]
  }

  return self.registration.showNotification(notificationTitle, notificationOptions)
})

// ============================================
// NOTIFICATION CLICK - Handle user interaction
// ============================================
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notification clicked:', event.action)

  event.notification.close()

  if (event.action === 'dismiss') {
    return
  }

  const urlToOpen = event.notification.data?.url || '/'

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url.includes(self.registration.scope) && 'focus' in client) {
            client.navigate(urlToOpen)
            return client.focus()
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen)
        }
      })
  )
})

console.log('[SW] Unified Service Worker loaded (PWA + Push Notifications)')
