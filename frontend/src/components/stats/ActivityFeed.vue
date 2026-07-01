<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { formatDistanceToNow, format } from 'date-fns'
import { arSA } from 'date-fns/locale'

const props = defineProps({
  courses: {
    type: Array,
    required: true,
    default: () => []
  },
  maxItems: {
    type: Number,
    default: 5
  }
})

const recentCourses = computed(() => 
  [...props.courses]
    .sort((a, b) => new Date(b.lastScrapedAt || b.updatedAt) - new Date(a.lastScrapedAt || a.updatedAt))
    .slice(0, props.maxItems)
)

const formatTime = (dateStr) => {
  if (!dateStr) return 'غير معروف'
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true, locale: arSA })
  } catch {
    return 'غير معروف'
  }
}

const formatDate = (dateStr) => {
  if (!dateStr) return ''
  try {
    return format(new Date(dateStr), 'd MMM yyyy HH:mm', { locale: arSA })
  } catch {
    return ''
  }
}

const getActivityIcon = (progress) => {
  if (progress === 100) return 'complete'
  if (progress > 0) return 'progress'
  return 'start'
}
</script>

<template>
  <div class="card-static p-5">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-slate-900 dark:text-white">
        النشاط الأخير
      </h3>
      <RouterLink
        to="/courses"
        class="text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white transition-colors"
      >
        عرض الكل
      </RouterLink>
    </div>

    <div v-if="recentCourses.length > 0" class="space-y-4">
      <div 
        v-for="course in recentCourses"
        :key="course.id"
        class="relative"
      >
        <RouterLink 
          :to="`/courses/${course.id}`"
          class="flex gap-3 p-3 -mx-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/30 transition-colors group"
        >
          <!-- Activity Icon -->
          <div 
            class="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
            :class="{
              'bg-success-100 dark:bg-success-900/30': getActivityIcon(course.progressPercentage) === 'complete',
              'bg-zinc-100 dark:bg-zinc-800': getActivityIcon(course.progressPercentage) === 'progress',
              'bg-slate-100 dark:bg-slate-700': getActivityIcon(course.progressPercentage) === 'start'
            }"
          >
            <!-- Complete Icon -->
            <svg 
              v-if="getActivityIcon(course.progressPercentage) === 'complete'"
              class="w-5 h-5 text-success-500" 
              fill="currentColor" viewBox="0 0 20 20"
            >
              <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd" />
            </svg>
            <!-- Progress Icon -->
            <svg 
              v-else-if="getActivityIcon(course.progressPercentage) === 'progress'"
              class="w-5 h-5 text-zinc-700 dark:text-zinc-300" 
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <!-- Start Icon -->
            <svg 
              v-else
              class="w-5 h-5 text-slate-400" 
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>

          <!-- Course Info -->
          <div class="flex-1 min-w-0">
            <h4 class="text-sm font-medium text-zinc-900 dark:text-white truncate group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors">
              {{ course.title }}
            </h4>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {{ course.progressPercentage }}% مكتمل • {{ course.completedLectures }}/{{ course.totalLectures }} محاضرة
            </p>
          </div>

          <!-- Time -->
          <div class="flex-shrink-0 text-right">
            <p 
              class="text-xs text-slate-500 dark:text-slate-400"
              :title="formatDate(course.lastScrapedAt || course.updatedAt)"
            >
              {{ formatTime(course.lastScrapedAt || course.updatedAt) }}
            </p>
          </div>
        </RouterLink>
      </div>
    </div>

    <!-- Empty State -->
    <div 
      v-else
      class="py-8 text-center"
    >
      <svg class="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <p class="text-sm text-slate-500 dark:text-slate-400">
        لا يوجد نشاط حديث
      </p>
    </div>
  </div>
</template>
