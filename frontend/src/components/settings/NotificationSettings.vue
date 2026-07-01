<script setup>
// ============================================
// NotificationSettings Component
// UI for managing push notification permissions
// ============================================

import { ref, onMounted, computed } from 'vue'
import {
  isPushSupported,
  isPWA,
  isIOS,
  isIOSVersionSupported,
  getPermissionStatus,
  subscribeToPush,
  unsubscribeFromPush,
  getCurrentSubscription,
  sendTestNotification,
  getNotificationStatus
} from '@/services/pushNotifications'

// ============================================
// STATE
// ============================================
const isLoading = ref(true)
const isToggling = ref(false)
const error = ref(null)
const success = ref(null)

// Notification status
const status = ref({
  supported: false,
  isPWA: false,
  isIOS: false,
  iosVersionSupported: true,
  permission: 'default',
  subscribed: false,
  firebaseConfigured: false
})

// ============================================
// COMPUTED
// ============================================

// Can we show the enable/disable toggle?
const canShowToggle = computed(() => {
  return status.value.supported && 
         status.value.firebaseConfigured &&
         status.value.permission !== 'denied'
})

// What's preventing notifications from working?
const blockerMessage = computed(() => {
  if (!status.value.supported) {
    return 'الإشعارات الفورية غير مدعومة في هذا المتصفح.'
  }

  if (!status.value.firebaseConfigured) {
    return 'الإشعارات الفورية غير مهيّأة. يرجى التواصل مع المسؤول.'
  }

  if (status.value.isIOS && !status.value.isPWA) {
    return 'على iPhone/iPad، يجب إضافة هذا التطبيق إلى الشاشة الرئيسية أولاً. اضغط على زر المشاركة واختر "إضافة إلى الشاشة الرئيسية".'
  }

  if (status.value.isIOS && !status.value.iosVersionSupported) {
    return 'الإشعارات الفورية تتطلب iOS 16.4 أو أحدث. يرجى تحديث جهازك.'
  }

  if (status.value.permission === 'denied') {
    return 'الإشعارات محظورة. يرجى تفعيلها من إعدادات المتصفح أو الجهاز.'
  }

  return null
})

// Status indicator color
const statusColor = computed(() => {
  if (status.value.subscribed) return 'bg-green-500'
  if (status.value.permission === 'denied') return 'bg-red-500'
  return 'bg-yellow-500'
})

// Status text
const statusText = computed(() => {
  if (status.value.subscribed) return 'مفعّل'
  if (status.value.permission === 'denied') return 'محظور'
  return 'معطّل'
})

// ============================================
// METHODS
// ============================================

// Load current notification status
async function loadStatus() {
  isLoading.value = true
  error.value = null
  
  try {
    status.value = await getNotificationStatus()
  } catch (e) {
    console.error('Failed to load notification status:', e)
  } finally {
    isLoading.value = false
  }
}

// Toggle notifications on/off
async function toggleNotifications() {
  isToggling.value = true
  error.value = null
  success.value = null
  
  try {
    if (status.value.subscribed) {
      await unsubscribeFromPush()
      success.value = 'تم تعطيل الإشعارات بنجاح'
    } else {
      await subscribeToPush()
      success.value = 'تم تفعيل الإشعارات بنجاح!'
    }
    
    // Reload status
    await loadStatus()
  } catch (e) {
    console.error('Failed to toggle notifications:', e)
    error.value = e.message || 'فشل تحديث إعدادات الإشعارات'
  } finally {
    isToggling.value = false
  }
}

// Send test notification
async function handleTestNotification() {
  try {
    await sendTestNotification()
    success.value = 'تم إرسال إشعار تجريبي!'
    
    // Clear success message after 3 seconds
    setTimeout(() => {
      success.value = null
    }, 3000)
  } catch (e) {
    error.value = 'فشل إرسال الإشعار التجريبي'
  }
}

// Open device settings (for when permission is denied)
function openSettings() {
  // Unfortunately, we can't programmatically open browser settings
  // But we can provide instructions
  if (status.value.isIOS) {
    alert('لتفعيل الإشعارات:\n\n1. افتح تطبيق الإعدادات\n2. انتقل إلى Safari\n3. اضغط على الإشعارات\n4. فعّل الإشعارات لهذا الموقع')
  } else {
    alert('لتفعيل الإشعارات:\n\n1. اضغط على أيقونة القفل في شريط العنوان\n2. ابحث عن "الإشعارات" في إعدادات الموقع\n3. غيّر الإعداد من "حظر" إلى "سماح"')
  }
}

// ============================================
// LIFECYCLE
// ============================================
onMounted(() => {
  loadStatus()
})
</script>

<template>
  <div class="notification-settings">
    <!-- Header -->
    <div class="flex items-center gap-3 mb-4">
      <div class="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
        <svg class="w-5 h-5 text-indigo-600 dark:text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
      </div>
      <div>
        <h3 class="font-semibold text-slate-900 dark:text-white">الإشعارات الفورية</h3>
        <p class="text-sm text-slate-500 dark:text-slate-400">احصل على تذكيرات يومية بشأن دوراتك</p>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="isLoading" class="flex items-center gap-3 py-4">
      <div class="animate-spin w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full"></div>
      <span class="text-slate-600 dark:text-slate-400">جارٍ التحقق من حالة الإشعارات...</span>
    </div>

    <!-- Content -->
    <div v-else class="space-y-4">
      <!-- Status Badge -->
      <div class="flex items-center gap-2">
        <div class="flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <div :class="[statusColor, 'w-2 h-2 rounded-full']"></div>
          <span class="text-sm font-medium text-slate-700 dark:text-slate-300">
            {{ statusText }}
          </span>
        </div>
        
        <!-- iOS PWA Badge -->
        <div v-if="status.isIOS && status.isPWA" 
          class="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs font-medium rounded-lg">
          iOS PWA
        </div>
      </div>

      <!-- Blocker Message -->
      <div v-if="blockerMessage" 
        class="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
        <div class="flex items-start gap-3">
          <svg class="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <div>
            <p class="text-sm text-amber-800 dark:text-amber-200">{{ blockerMessage }}</p>
            
            <!-- Settings Button for Denied Permission -->
            <button v-if="status.permission === 'denied'"
              @click="openSettings"
              class="mt-2 text-sm font-medium text-amber-700 dark:text-amber-300 hover:underline">
              كيفية التفعيل ←
            </button>
          </div>
        </div>
      </div>

      <!-- Toggle Switch -->
      <div v-if="canShowToggle" class="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
        <div>
          <p class="font-medium text-slate-900 dark:text-white">تذكيرات يومية</p>
          <p class="text-sm text-slate-500 dark:text-slate-400">استقبل إشعارات في الساعة 9 صباحاً</p>
        </div>
        
        <button
          @click="toggleNotifications"
          :disabled="isToggling"
          class="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 disabled:opacity-50"
          :class="status.subscribed ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'"
        >
          <span
            class="inline-block h-4 w-4 transform rounded-full bg-white transition-transform shadow"
            :class="status.subscribed ? 'translate-x-6' : 'translate-x-1'"
          />
        </button>
      </div>

      <!-- Test Notification Button -->
      <button v-if="status.subscribed"
        @click="handleTestNotification"
        class="w-full py-2.5 px-4 text-sm font-medium text-indigo-600 dark:text-indigo-400 
               bg-indigo-50 dark:bg-indigo-900/20 hover:bg-indigo-100 dark:hover:bg-indigo-900/30 
               rounded-xl transition-colors">
        إرسال إشعار تجريبي
      </button>

      <!-- Error Message -->
      <div v-if="error" 
        class="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
        <div class="flex items-start gap-3">
          <svg class="w-5 h-5 text-red-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p class="text-sm text-red-800 dark:text-red-200">{{ error }}</p>
        </div>
      </div>

      <!-- Success Message -->
      <div v-if="success" 
        class="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-xl">
        <div class="flex items-start gap-3">
          <svg class="w-5 h-5 text-green-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p class="text-sm text-green-800 dark:text-green-200">{{ success }}</p>
        </div>
      </div>

      <!-- Info Section -->
      <div class="pt-4 border-t border-slate-200 dark:border-slate-700">
        <h4 class="text-sm font-medium text-slate-900 dark:text-white mb-2">ما الذي ستتلقّاه:</h4>
        <ul class="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <li class="flex items-center gap-2">
            <svg class="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
            تذكيرات تقدّم يومية
          </li>
          <li class="flex items-center gap-2">
            <svg class="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
            تحديثات مخصّصة للدورات
          </li>
          <li class="flex items-center gap-2">
            <svg class="w-4 h-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
            تحفيز لمواصلة التعلّم
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
