// ============================================
// Push Notification Service using Firebase Cloud Messaging
// Handles FCM registration and token management
// ============================================

import { initializeApp } from 'firebase/app'
import { getMessaging, getToken, deleteToken, onMessage } from 'firebase/messaging'
import { supabase } from './supabase'

// ============================================
// FIREBASE CONFIGURATION
// Get these from Firebase Console -> Project Settings
// ============================================
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
}

// VAPID key for web push
const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY

// ============================================
// INITIALIZE FIREBASE
// ============================================
let app = null
let messaging = null

function initializeFirebase() {
  if (!app) {
    // Check if config is valid
    if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
      console.warn('[FCM] Firebase not configured')
      return false
    }
    
    try {
      app = initializeApp(firebaseConfig)
      messaging = getMessaging(app)
      console.log('[FCM] Firebase initialized')
      return true
    } catch (error) {
      console.error('[FCM] Firebase init error:', error)
      return false
    }
  }
  return true
}

// ============================================
// CHECK: Is Push Notification supported?
// ============================================
export function isPushSupported() {
  if (!('serviceWorker' in navigator)) {
    console.log('[FCM] Service Worker not supported')
    return false
  }
  
  if (!('Notification' in window)) {
    console.log('[FCM] Notification API not supported')
    return false
  }
  
  // Check if Firebase config is present
  if (!firebaseConfig.apiKey || !VAPID_KEY) {
    console.log('[FCM] Firebase not configured')
    return false
  }
  
  return true
}

// ============================================
// CHECK: Is app running as PWA?
// Required for push notifications on iOS
// ============================================
export function isPWA() {
  const isStandalone = window.matchMedia('(display-mode: standalone)').matches
  const isIOSPWA = window.navigator.standalone === true
  return isStandalone || isIOSPWA
}

// ============================================
// CHECK: Is iOS device?
// ============================================
export function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream
}

// ============================================
// CHECK: iOS version (16.4+ required for push)
// ============================================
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

// ============================================
// GET: Current permission status
// ============================================
export function getPermissionStatus() {
  if (!('Notification' in window)) {
    return 'unsupported'
  }
  return Notification.permission
}

// ============================================
// REQUEST: Notification permission
// Must be called from a user gesture
// ============================================
export async function requestPermission() {
  if (!isPushSupported()) {
    throw new Error('Push notifications are not supported')
  }
  
  const permission = await Notification.requestPermission()
  console.log('[FCM] Permission:', permission)
  return permission
}

// ============================================
// GET: Current FCM token from Supabase
// ============================================
export async function getCurrentSubscription() {
  const deviceId = getDeviceId()
  
  const { data, error } = await supabase
    .from('push_subscriptions')
    .select('*')
    .eq('device_id', deviceId)
    .eq('is_active', true)
    .maybeSingle()
  
  if (error && error.code !== 'PGRST116') { // PGRST116 = no rows
    console.error('[FCM] Error fetching subscription:', error)
  }
  
  return data || null
}

// ============================================
// SUBSCRIBE: Get FCM token and save to Supabase
// ============================================
export async function subscribeToPush() {
  if (!VAPID_KEY) {
    throw new Error('VAPID key not configured')
  }
  
  // Check permission
  const permission = getPermissionStatus()
  if (permission === 'denied') {
    throw new Error('Notification permission denied')
  }
  
  if (permission === 'default') {
    const newPermission = await requestPermission()
    if (newPermission !== 'granted') {
      throw new Error('Permission not granted')
    }
  }
  
  // Initialize Firebase
  if (!initializeFirebase()) {
    throw new Error('Firebase not configured')
  }
  
  // Register service worker
  const registration = await registerServiceWorker()
  
  try {
    // Get FCM token
    console.log('[FCM] Getting token...')
    const token = await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration
    })
    
    if (!token) {
      throw new Error('Failed to get FCM token')
    }
    
    console.log('[FCM] Token received')
    
    // Save to Supabase
    await saveTokenToServer(token)
    
    return token
  } catch (error) {
    console.error('[FCM] Token error:', error)
    throw error
  }
}

// ============================================
// UNSUBSCRIBE: Remove FCM token
// ============================================
export async function unsubscribeFromPush() {
  try {
    // Initialize Firebase if needed
    if (messaging) {
      await deleteToken(messaging)
    }
    
    // Remove from Supabase
    await removeTokenFromServer()
    
    console.log('[FCM] Unsubscribed')
    return true
  } catch (error) {
    console.error('[FCM] Unsubscribe error:', error)
    throw error
  }
}

// ============================================
// SAVE: Store FCM token in Supabase
// ============================================
async function saveTokenToServer(token) {
  const deviceId = getDeviceId()
  
  console.log('[FCM] Saving token...')
  
  const { data, error } = await supabase
    .from('push_subscriptions')
    .upsert({
      device_id: deviceId,
      fcm_token: token,
      user_agent: navigator.userAgent,
      is_active: true,
      updated_at: new Date().toISOString()
    }, {
      onConflict: 'device_id'
    })
    .select()
  
  if (error) {
    console.error('[FCM] Save error:', error)
    throw new Error('Failed to save subscription')
  }
  
  console.log('[FCM] Token saved')
  return data
}

// ============================================
// REMOVE: Deactivate token in Supabase
// ============================================
async function removeTokenFromServer() {
  const deviceId = getDeviceId()
  
  const { error } = await supabase
    .from('push_subscriptions')
    .update({ is_active: false })
    .eq('device_id', deviceId)
  
  if (error) {
    console.error('[FCM] Remove error:', error)
  }
}

// ============================================
// DEVICE ID: Unique identifier for this device
// ============================================
function getDeviceId() {
  const storageKey = 'fcm_device_id'
  let deviceId = localStorage.getItem(storageKey)
  
  if (!deviceId) {
    deviceId = crypto.randomUUID ? crypto.randomUUID() : 
      'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0
        const v = c === 'x' ? r : (r & 0x3) | 0x8
        return v.toString(16)
      })
    localStorage.setItem(storageKey, deviceId)
  }
  
  return deviceId
}

// ============================================
// REGISTER: Service Worker
// ============================================
export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    throw new Error('Service Worker not supported')
  }
  
  try {
    // Register the Firebase messaging service worker
    const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/'
    })
    
    console.log('[FCM] Service Worker registered')
    return registration
  } catch (error) {
    console.error('[FCM] SW registration failed:', error)
    throw error
  }
}

// ============================================
// LISTEN: Foreground messages
// When app is open and receives a push
// ============================================
export function onForegroundMessage(callback) {
  if (!initializeFirebase() || !messaging) {
    return () => {}
  }
  
  return onMessage(messaging, (payload) => {
    console.log('[FCM] Foreground message:', payload)
    callback(payload)
  })
}

// ============================================
// TEST: Send a test notification (local only)
// ============================================
export async function sendTestNotification() {
  if (Notification.permission !== 'granted') {
    throw new Error('Permission not granted')
  }
  
  new Notification('Test Notification', {
    body: 'Push notifications are working! 🎉',
    icon: '/favicon.svg'
  })
  
  return true
}

// ============================================
// STATUS: Get full notification status
// ============================================
export async function getNotificationStatus() {
  const subscription = await getCurrentSubscription()
  
  return {
    supported: isPushSupported(),
    isPWA: isPWA(),
    isIOS: isIOS(),
    iosVersionSupported: isIOSVersionSupported(),
    permission: getPermissionStatus(),
    subscribed: !!subscription,
    subscription: subscription,
    firebaseConfigured: !!firebaseConfig.apiKey && !!VAPID_KEY
  }
}
