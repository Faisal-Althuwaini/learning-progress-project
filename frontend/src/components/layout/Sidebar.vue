<script setup>
import { RouterLink, useRoute } from 'vue-router'
import { useCourseStore } from '@/stores/courseStore'
import { computed } from 'vue'

const props = defineProps({
  isOpen: Boolean
})

const emit = defineEmits(['close'])

const route = useRoute()
const store = useCourseStore()

const menuItems = [
  {
    name: 'الرئيسية',
    path: '/',
    routeName: 'dashboard',
    icon: 'home'
  },
  {
    name: 'جميع الدورات',
    path: '/courses',
    routeName: 'courses',
    icon: 'book'
  },
  {
    name: 'الإحصائيات',
    path: '/stats',
    routeName: 'stats',
    icon: 'chart'
  },
  {
    name: 'الإعدادات',
    path: '/settings',
    routeName: 'settings',
    icon: 'settings'
  },
]

const quickStats = computed(() => [
  { label: 'إجمالي الدورات', value: store.courses.length },
  { label: 'قيد التنفيذ', value: store.inProgressCourses.length },
  { label: 'مكتملة', value: store.completedCourses.length },
])
</script>

<template>
  <!-- Overlay for mobile -->
  <div 
    v-if="isOpen"
    class="fixed inset-0 bg-black/50 backdrop-blur-sm z-40 lg:hidden"
    @click="emit('close')"
  />

  <!-- Sidebar -->
  <aside
    class="fixed top-16 right-0 bottom-0 w-64 z-40 transition-transform duration-300 ease-out"
    :class="isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0 lg:hidden'"
  >
    <div class="h-full flex flex-col glass border-r border-slate-200/50 dark:border-slate-700/50">
      <!-- Navigation -->
      <nav class="flex-1 p-4 space-y-1 overflow-y-auto">
        <RouterLink
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="sidebar-link"
          :class="{ 
            'sidebar-link-active': route.name === item.routeName || 
              (item.routeName === 'courses' && route.name === 'course-detail')
          }"
          @click="emit('close')"
        >
          <!-- Home Icon -->
          <svg v-if="item.icon === 'home'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
          </svg>
          <!-- Book Icon -->
          <svg v-else-if="item.icon === 'book'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          <!-- Chart Icon -->
          <svg v-else-if="item.icon === 'chart'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <!-- Settings Icon -->
          <svg v-else-if="item.icon === 'settings'" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>{{ item.name }}</span>
        </RouterLink>
      </nav>

      <!-- Quick Stats -->
      <div class="p-4 border-t border-slate-200/50 dark:border-slate-700/50">
        <h3 class="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
          إحصائيات سريعة
        </h3>
        <div class="space-y-2">
          <div 
            v-for="stat in quickStats" 
            :key="stat.label"
            class="flex items-center justify-between p-2 rounded-lg bg-slate-100 dark:bg-slate-800/50"
          >
            <span class="text-sm text-slate-600 dark:text-slate-400">{{ stat.label }}</span>
            <span class="text-sm font-bold text-slate-900 dark:text-white">{{ stat.value }}</span>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="p-4 border-t border-slate-200/50 dark:border-slate-700/50">
        <div class="flex items-center gap-3 p-3 rounded-xl bg-zinc-100 dark:bg-zinc-800">
          <div class="w-10 h-10 rounded-lg bg-zinc-900 dark:bg-white flex items-center justify-center">
            <span class="text-lg">📊</span>
          </div>
          <div>
            <p class="text-sm font-medium text-slate-900 dark:text-white">تتبّع التقدّم</p>
            <p class="text-xs text-slate-500 dark:text-slate-400">مزامنة من الإضافة</p>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar-link {
  @apply flex items-center gap-3 px-4 py-3 text-sm font-medium;
  @apply text-slate-600 dark:text-slate-300;
  @apply hover:text-zinc-900 dark:hover:text-white;
  @apply hover:bg-slate-100 dark:hover:bg-slate-800/50;
  @apply rounded-xl transition-all duration-200;
}

.sidebar-link-active {
  @apply text-zinc-900 dark:text-white;
  @apply bg-zinc-100 dark:bg-zinc-800;
  @apply shadow-sm;
}
</style>
