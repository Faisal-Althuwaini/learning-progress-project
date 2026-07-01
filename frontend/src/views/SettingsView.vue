<script setup>
// ============================================
// SettingsView
// Settings page for notifications and preferences
// ============================================

import NotificationSettings from '@/components/settings/NotificationSettings.vue'
</script>

<template>
  <div class="max-w-2xl mx-auto">
    <!-- Header -->
    <div class="mb-8">
      <h1 class="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white">
        الإعدادات
      </h1>
      <p class="mt-2 text-slate-600 dark:text-slate-400">
        إدارة تفضيلات الإشعارات وإعدادات التطبيق
      </p>
    </div>

    <!-- Settings Cards -->
    <div class="space-y-6">
      <!-- Notifications Card -->
      <div class="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700/50 p-6 shadow-sm">
        <NotificationSettings />
      </div>

      <!-- App Info Card -->
      <div class="bg-white dark:bg-slate-800/50 rounded-2xl border border-slate-200 dark:border-slate-700/50 p-6 shadow-sm">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 bg-slate-100 dark:bg-slate-700 rounded-xl flex items-center justify-center">
            <svg class="w-5 h-5 text-slate-600 dark:text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h3 class="font-semibold text-slate-900 dark:text-white">عن التطبيق</h3>
            <p class="text-sm text-slate-500 dark:text-slate-400">مركز تعلّم فيصل</p>
          </div>
        </div>

        <div class="space-y-3 text-sm">
          <div class="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <span class="text-slate-600 dark:text-slate-400">الإصدار</span>
            <span class="font-medium text-slate-900 dark:text-white">1.0.0</span>
          </div>

          <div class="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <span class="text-slate-600 dark:text-slate-400">النوع</span>
            <span class="font-medium text-slate-900 dark:text-white">تطبيق ويب تقدّمي</span>
          </div>

          <div class="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
            <span class="text-slate-600 dark:text-slate-400">الخادم</span>
            <span class="font-medium text-slate-900 dark:text-white">Supabase</span>
          </div>
        </div>
      </div>

      <!-- PWA Installation Guide -->
      <div class="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg">
        <div class="flex items-center gap-3 mb-4">
          <div class="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" 
                d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <h3 class="font-semibold">ثبّت على جهازك</h3>
            <p class="text-sm text-white/80">أضف إلى الشاشة الرئيسية للحصول على أفضل تجربة</p>
          </div>
        </div>

        <div class="space-y-2 text-sm text-white/90">
          <p><strong>iOS Safari:</strong> اضغط على زر المشاركة ← "إضافة إلى الشاشة الرئيسية"</p>
          <p><strong>Android Chrome:</strong> اضغط على القائمة ← "تثبيت التطبيق" أو "إضافة إلى الشاشة الرئيسية"</p>
          <p><strong>سطح المكتب:</strong> ابحث عن أيقونة التثبيت في شريط العنوان</p>
        </div>
      </div>
    </div>
  </div>
</template>
