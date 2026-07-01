<script setup>
defineProps({
  currentStreak:  { type: Number, default: 0 },
  longestStreak:  { type: Number, default: 0 },
  totalActiveDays: { type: Number, default: 0 },
})
</script>

<template>
  <div class="card-static p-5">
    <h3 class="text-lg font-semibold text-slate-900 dark:text-white mb-4">
      سلسلة التعلم
    </h3>

    <div class="grid grid-cols-3 gap-4 text-center">
      <!-- Current streak -->
      <div class="flex flex-col items-center gap-1">
        <span class="text-3xl">🔥</span>
        <span class="text-3xl font-bold text-slate-900 dark:text-white">{{ currentStreak }}</span>
        <span class="text-xs text-slate-500 dark:text-slate-400">السلسلة الحالية</span>
        <span class="text-[11px] text-slate-400">يوم</span>
      </div>

      <!-- Longest streak -->
      <div class="flex flex-col items-center gap-1 border-x border-zinc-200 dark:border-zinc-700">
        <span class="text-3xl">🏆</span>
        <span class="text-3xl font-bold text-amber-500">{{ longestStreak }}</span>
        <span class="text-xs text-slate-500 dark:text-slate-400">أطول سلسلة</span>
        <span class="text-[11px] text-slate-400">يوم</span>
      </div>

      <!-- Total active days -->
      <div class="flex flex-col items-center gap-1">
        <span class="text-3xl">📅</span>
        <span class="text-3xl font-bold text-emerald-500">{{ totalActiveDays }}</span>
        <span class="text-xs text-slate-500 dark:text-slate-400">أيام التعلم</span>
        <span class="text-[11px] text-slate-400">إجمالاً</span>
      </div>
    </div>

    <!-- Streak status message -->
    <div
      class="mt-4 p-3 rounded-xl text-center text-sm"
      :class="currentStreak > 0
        ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
        : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700'"
    >
      <span v-if="currentStreak >= 7">🌟 أداء رائع! سلسلة {{ currentStreak }} يوم متواصل</span>
      <span v-else-if="currentStreak > 0">واصل التعلّم! أنت في سلسلة {{ currentStreak }} {{ currentStreak === 1 ? 'يوم' : 'أيام' }}</span>
      <span v-else>ابدأ سلسلتك اليوم! تعلّم شيئاً جديداً الآن</span>
    </div>
  </div>
</template>
