<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter, RouterLink } from 'vue-router'
import { formatDistanceToNow, format } from 'date-fns'
import { arSA } from 'date-fns/locale'
import { useCourseStore } from '@/stores/courseStore'
import CourseProgress from '@/components/course/CourseProgress.vue'
import SectionList from '@/components/course/SectionList.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import ErrorAlert from '@/components/common/ErrorAlert.vue'
import ConfirmDialog from '@/components/common/ConfirmDialog.vue'

const route = useRoute()
const router = useRouter()
const store = useCourseStore()

const isDeleteDialogOpen = ref(false)
const isDeleting = ref(false)

// Load course on mount
onMounted(async () => {
  await loadCourse()
})

// Reload if route param changes
watch(() => route.params.id, async () => {
  if (route.params.id) {
    await loadCourse()
  }
})

const loadCourse = async () => {
  try {
    await store.fetchCourseById(route.params.id)
  } catch (error) {
    // Error is handled in store
  }
}

const course = computed(() => store.currentCourse)

const formattedLastSync = computed(() => {
  if (!course.value?.lastScrapedAt) return 'لم يتزامن بعد'
  try {
    return formatDistanceToNow(new Date(course.value.lastScrapedAt), { addSuffix: true, locale: arSA })
  } catch {
    return 'غير معروف'
  }
})

const formattedCreatedAt = computed(() => {
  if (!course.value?.createdAt) return 'غير معروف'
  try {
    return format(new Date(course.value.createdAt), 'd MMM yyyy', { locale: arSA })
  } catch {
    return 'غير معروف'
  }
})

const lecturesRemaining = computed(() => {
  if (!course.value) return 0
  return course.value.totalLectures - course.value.completedLectures
})

// Delete handlers
const openDeleteDialog = () => {
  isDeleteDialogOpen.value = true
}

const closeDeleteDialog = () => {
  isDeleteDialogOpen.value = false
}

const confirmDelete = async () => {
  if (!course.value) return
  
  isDeleting.value = true
  try {
    await store.deleteCourse(course.value.id)
    router.push('/courses')
  } finally {
    isDeleting.value = false
    closeDeleteDialog()
  }
}
</script>

<template>
  <div class="space-y-6">
    <!-- Breadcrumb -->
    <nav class="flex items-center gap-2 text-sm">
      <RouterLink to="/" class="text-slate-500 hover:text-zinc-900 dark:hover:text-white transition-colors">
        الرئيسية
      </RouterLink>
      <svg class="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
      </svg>
      <RouterLink to="/courses" class="text-slate-500 hover:text-zinc-900 dark:hover:text-white transition-colors">
        الدورات
      </RouterLink>
      <svg class="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
      </svg>
      <span class="text-slate-900 dark:text-white font-medium truncate max-w-xs">
        {{ course?.title || 'جارٍ التحميل...' }}
      </span>
    </nav>

    <!-- Loading State -->
    <LoadingSpinner v-if="store.loading && !course" text="جارٍ تحميل تفاصيل الدورة..." />

    <!-- Error State -->
    <ErrorAlert 
      v-else-if="store.error && !course"
      :message="store.error"
      @retry="loadCourse"
      @dismiss="store.clearError()"
    />

    <!-- Course Content -->
    <template v-else-if="course">
      <!-- Course Header -->
      <div class="card-static p-6">
        <div class="flex flex-col lg:flex-row gap-6">
          <!-- Progress Circle -->
          <div class="flex justify-center lg:justify-start">
            <CourseProgress 
              :percentage="course.progressPercentage" 
              :size="120"
              :stroke-width="10"
            />
          </div>

          <!-- Course Info -->
          <div class="flex-1 min-w-0">
            <div class="flex items-start justify-between gap-4">
              <div>
                <h1 class="text-2xl lg:text-3xl font-bold font-display text-slate-900 dark:text-white text-balance">
                  {{ course.title }}
                </h1>
                <p class="text-slate-500 dark:text-slate-400 mt-2">
                  {{ course.sections?.length || 0 }} أقسام • {{ course.totalLectures }} محاضرة
                </p>
              </div>

              <!-- Status Badge -->
              <span
                class="flex-shrink-0"
                :class="{
                  'badge-success': course.progressPercentage === 100,
                  'badge-gray': course.progressPercentage > 0 && course.progressPercentage < 100,
                  'badge-warning': course.progressPercentage === 0
                }"
              >
                {{ course.progressPercentage === 100 ? 'مكتملة' : course.progressPercentage > 0 ? 'قيد التنفيذ' : 'لم تبدأ' }}
              </span>
            </div>

            <!-- Stats Row -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
              <div class="text-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50">
                <p class="text-2xl font-bold text-zinc-900 dark:text-white">{{ course.completedLectures }}</p>
                <p class="text-xs text-slate-500 dark:text-slate-400">مكتملة</p>
              </div>
              <div class="text-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50">
                <p class="text-2xl font-bold text-slate-900 dark:text-white">{{ lecturesRemaining }}</p>
                <p class="text-xs text-slate-500 dark:text-slate-400">متبقّية</p>
              </div>
              <div class="text-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50">
                <p class="text-2xl font-bold text-slate-900 dark:text-white">{{ course.progressPercentage }}%</p>
                <p class="text-xs text-slate-500 dark:text-slate-400">التقدّم</p>
              </div>
              <div class="text-center p-3 rounded-xl bg-slate-50 dark:bg-slate-700/50">
                <p class="text-sm font-bold text-slate-900 dark:text-white">{{ formattedCreatedAt }}</p>
                <p class="text-xs text-slate-500 dark:text-slate-400">بدأت في</p>
              </div>
            </div>

            <!-- Progress Bar -->
            <div class="mt-6">
              <div class="flex items-center justify-between mb-2">
                <span class="text-sm text-slate-600 dark:text-slate-400">
                  {{ course.completedLectures }} من {{ course.totalLectures }} محاضرة مكتملة
                </span>
                <span class="text-sm font-bold text-slate-900 dark:text-white">
                  {{ course.progressPercentage }}%
                </span>
              </div>
              <div class="progress-bar h-3">
                <div 
                  class="progress-bar-fill"
                  :style="{ width: `${course.progressPercentage}%` }"
                />
              </div>
            </div>

            <!-- Actions -->
            <div class="flex flex-wrap items-center gap-3 mt-6">
              <a 
                v-if="course.url"
                :href="course.url"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-primary"
              >
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                فتح في يوديمي
              </a>
              <RouterLink to="/courses" class="btn-secondary">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
                العودة للدورات
              </RouterLink>
              <button @click="openDeleteDialog" class="btn-ghost text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-900/20">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                حذف
              </button>
            </div>

            <!-- Last Synced -->
            <div class="flex items-center gap-2 mt-4 text-sm text-slate-500 dark:text-slate-400">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              آخر مزامنة {{ formattedLastSync }}
            </div>
          </div>
        </div>
      </div>

      <!-- Sections -->
      <SectionList :sections="course.sections || []" />
    </template>

    <!-- Delete Confirmation Dialog -->
    <ConfirmDialog
      :is-open="isDeleteDialogOpen"
      title="حذف الدورة"
      :message="`هل أنت متأكد من حذف '${course?.title}'؟ لا يمكن التراجع عن هذا الإجراء.`"
      confirm-text="حذف"
      variant="danger"
      :loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="closeDeleteDialog"
    />
  </div>
</template>
