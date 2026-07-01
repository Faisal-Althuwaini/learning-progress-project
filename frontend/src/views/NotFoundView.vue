<script setup>
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="flex flex-col items-center justify-center min-h-[60vh] text-center">
    <div class="text-8xl mb-4">🔍</div>
    <h1 class="text-4xl font-bold text-slate-900 dark:text-white mb-2">404</h1>
    <p class="text-slate-600 dark:text-slate-400 mb-6">الصفحة غير موجودة</p>
    <RouterLink to="/" class="btn-primary">الذهاب للرئيسية</RouterLink>
  </div>
</template>
