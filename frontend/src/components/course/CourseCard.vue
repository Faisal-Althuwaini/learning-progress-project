<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { formatDistanceToNow } from 'date-fns'
import { arSA } from 'date-fns/locale'
import CourseProgress from './CourseProgress.vue'

const props = defineProps({
  course: {
    type: Object,
    required: true
  }
})


const lastUpdated = computed(() => {
  if (!props.course.lastScrapedAt) return 'لم يتزامن بعد'
  try {
    return formatDistanceToNow(new Date(props.course.lastScrapedAt), { addSuffix: true, locale: arSA })
  } catch {
    return 'غير معروف'
  }
})

const statusBadge = computed(() => {
  const progress = props.course.progressPercentage
  if (progress === 100) return { text: 'مكتملة', class: 'badge-success' }
  if (progress > 0) return { text: 'قيد التنفيذ', class: 'badge-gray' }
  return { text: 'لم تبدأ', class: 'badge-warning' }
})

const progressColor = computed(() => {
  const progress = props.course.progressPercentage
  if (progress >= 70) return 'from-success-400 to-success-500'
  if (progress >= 30) return 'from-warning-400 to-warning-500'
  return 'from-zinc-400 to-zinc-500'
})
</script>

<template>
  <div class="card group cursor-pointer w-full max-w-full overflow-hidden">
    <RouterLink :to="`/courses/${course.id}`" class="block p-4 sm:p-5">
      <!-- Header -->
      <div class="flex items-start justify-between gap-3 mb-4">
        <div class="flex-1 min-w-0">
          <h3 class="font-semibold text-zinc-900 dark:text-white text-base sm:text-lg leading-tight line-clamp-2 group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition-colors break-words">
            {{ course.title }}
          </h3>
          <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {{ course.sectionCount || 0 }} أقسام
          </p>
        </div>
        <span :class="statusBadge.class" class="flex-shrink-0 text-[10px] sm:text-xs">{{ statusBadge.text }}</span>
      </div>

      <!-- Progress Circle -->
      <div class="flex items-center gap-3 sm:gap-4 mb-4">
        <CourseProgress 
          :percentage="course.progressPercentage" 
          :size="48"
          class="flex-shrink-0"
        />
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between mb-2 gap-2">
            <span class="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
              {{ course.completedLectures }}/{{ course.totalLectures }} محاضرة
            </span>
            <span class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex-shrink-0">
              {{ course.progressPercentage }}%
            </span>
          </div>
          <!-- Progress Bar -->
          <div class="progress-bar">
            <div 
              class="progress-bar-fill"
              :style="{ width: `${course.progressPercentage}%`, '--progress-width': `${course.progressPercentage}%` }"
            />
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="flex items-center justify-between text-sm">
        <span class="text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          {{ lastUpdated }}
        </span>
      </div>
    </RouterLink>

    <!-- Action Buttons -->
    <div class="px-4 sm:px-5 pb-4 pt-0 flex gap-2">
      <RouterLink 
        :to="`/courses/${course.id}`"
        class="flex-1 btn btn-sm bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-600 min-w-0"
      >
        <svg class="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
        <span class="hidden sm:inline truncate">عرض التفاصيل</span>
        <span class="sm:hidden">عرض</span>
      </RouterLink>
      <a 
        v-if="course.url"
        :href="course.url"
        target="_blank"
        rel="noopener noreferrer"
        class="btn btn-sm bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-900 hover:text-white dark:hover:bg-white dark:hover:text-zinc-900 flex-shrink-0"
        @click.stop
      >
        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
      </a>
    </div>
  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
