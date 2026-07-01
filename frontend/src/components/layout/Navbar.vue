<script setup>
import { ref, onMounted, onUnmounted } from "vue";
import { RouterLink } from "vue-router";
import { useCourseStore } from "@/stores/courseStore";
import { format } from "date-fns";
import { arSA } from "date-fns/locale";

const props = defineProps({
  isDarkMode: Boolean,
});

const emit = defineEmits(["toggle-dark-mode", "toggle-sidebar"]);

const store = useCourseStore();
const currentTime = ref(new Date());
let timeInterval = null;

onMounted(() => {
  timeInterval = setInterval(() => {
    currentTime.value = new Date();
  }, 1000);
});

onUnmounted(() => {
  if (timeInterval) clearInterval(timeInterval);
});

const handleRefresh = async () => {
  await store.refreshCourses();
};
</script>

<template>
  <nav
    class="fixed top-0 left-0 right-0 z-50 h-16 glass border-b border-slate-200/50 dark:border-slate-700/50"
  >
    <div class="h-full px-4 lg:px-6 flex items-center justify-between">
      <!-- Left: Logo & Menu Toggle -->
      <div class="flex items-center gap-4">
        <button
          @click="emit('toggle-sidebar')"
          class="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors lg:hidden"
          aria-label="تبديل القائمة"
        >
          <svg
            class="w-6 h-6 text-slate-600 dark:text-slate-300"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>

        <RouterLink to="/" class="flex items-center gap-3 group">
          <div
            class="w-10 h-10 bg-zinc-900 dark:bg-white rounded-xl flex items-center justify-center shadow-lg group-hover:shadow-xl transition-shadow"
          >
            <span class="text-2xl">🎓</span>
          </div>
          <div class="hidden sm:block">
            <h1
              class="font-display font-bold text-lg text-slate-900 dark:text-white leading-tight"
            >
              كورسات فيصل
            </h1>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              لوحة التقدم
            </p>
          </div>
        </RouterLink>
      </div>

      <!-- Center: Nav Links (Desktop) -->
      <div class="hidden md:flex items-center gap-1">
        <RouterLink
          to="/"
          class="nav-link"
          :class="{ 'nav-link-active': $route.name === 'dashboard' }"
        >
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
            />
          </svg>
          الرئيسية
        </RouterLink>
        <RouterLink
          to="/courses"
          class="nav-link"
          :class="{
            'nav-link-active':
              $route.name === 'courses' || $route.name === 'course-detail',
          }"
        >
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
          الدورات
        </RouterLink>
        <RouterLink
          to="/stats"
          class="nav-link"
          :class="{ 'nav-link-active': $route.name === 'stats' }"
        >
          <svg
            class="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
          الإحصائيات
        </RouterLink>
      </div>

      <!-- Right: Actions -->
      <div class="flex items-center gap-2">
        <!-- Current Time -->
        <div
          class="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          <svg
            class="w-4 h-4 text-slate-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span class="text-sm font-mono text-slate-600 dark:text-slate-300">
            {{ format(currentTime, "d MMM، HH:mm", { locale: arSA }) }}
          </span>
        </div>

        <!-- Refresh Button -->
        <button
          @click="handleRefresh"
          :disabled="store.loading"
          class="p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-50"
          aria-label="تحديث البيانات"
        >
          <svg
            class="w-5 h-5 text-slate-600 dark:text-slate-300"
            :class="{ 'animate-spin': store.loading }"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
        </button>

        <!-- Dark Mode Toggle -->
        <button
          @click="emit('toggle-dark-mode')"
          class="p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
          aria-label="تبديل الوضع الليلي"
        >
          <svg
            v-if="isDarkMode"
            class="w-5 h-5 text-yellow-500"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              fill-rule="evenodd"
              d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"
              clip-rule="evenodd"
            />
          </svg>
          <svg
            v-else
            class="w-5 h-5 text-slate-600"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"
            />
          </svg>
        </button>
      </div>
    </div>
  </nav>
</template>

<style scoped>
.nav-link {
  @apply flex items-center gap-2 px-4 py-2 text-sm font-medium;
  @apply text-slate-600 dark:text-slate-300;
  @apply hover:text-zinc-900 dark:hover:text-white;
  @apply hover:bg-slate-100 dark:hover:bg-slate-800;
  @apply rounded-xl transition-all duration-200;
}

.nav-link-active {
  @apply text-zinc-900 dark:text-white;
  @apply bg-zinc-100 dark:bg-zinc-800;
}
</style>
