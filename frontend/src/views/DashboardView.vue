<script setup>
import { onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useCourseStore } from '@/stores/courseStore'
import StatsCard from '@/components/stats/StatsCard.vue'
import ProgressChart from '@/components/stats/ProgressChart.vue'
import StatusChart from '@/components/stats/StatusChart.vue'
import ActivityFeed from '@/components/stats/ActivityFeed.vue'
import StreakCard from '@/components/stats/StreakCard.vue'
import LearningHeatmap from '@/components/stats/LearningHeatmap.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'
import EmptyState from '@/components/common/EmptyState.vue'

const store = useCourseStore()

onMounted(async () => {
  await Promise.all([
    store.fetchCourses(),
    store.fetchStats(),
    store.fetchActivityLog(),
  ])
})

const stats = computed(() => store.stats || {
  totalCourses: store.courses.length,
  totalLecturesCompleted: store.totalLecturesCompleted,
  coursesCompleted: store.completedCourses.length,
  averageProgress: store.averageProgress,
  coursesInProgress: store.inProgressCourses.length,
  coursesNotStarted: store.notStartedCourses.length,
})
</script>

<template>
  <div class="space-y-8">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h1 class="text-3xl font-bold font-display gradient-text">
          الرئيسية
        </h1>
        <p class="text-slate-600 dark:text-slate-400 mt-1">
          تتبّع تقدّمك في التعلّم عبر جميع الدورات
        </p>
      </div>
      <RouterLink to="/courses" class="btn-primary">
        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
        عرض جميع الدورات
      </RouterLink>
    </div>

    <!-- Loading State -->
    <LoadingSpinner v-if="store.loading && store.courses.length === 0" text="جارٍ تحميل اللوحة..." />

    <!-- Empty State -->
    <EmptyState
      v-else-if="!store.loading && store.courses.length === 0"
      icon="sync"
      title="لا توجد دورات مضافة بعد"
      message="ثبّت إضافة المتصفح وزامن دوراتك في يوديمي لتبدأ في تتبّع تقدّمك."
      action-text="اعرف أكثر"
    />

    <!-- Dashboard Content -->
    <template v-else>
      <!-- Stats Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="إجمالي الدورات"
          :value="stats.totalCourses || 0"
          icon="book"
          color="black"
          subtitle="دورات مُتابَعة"
        />
        <StatsCard
          title="المحاضرات المكتملة"
          :value="stats.totalLecturesCompleted || 0"
          icon="play"
          color="blue"
          :subtitle="`من ${store.totalLectures} إجمالاً`"
        />
        <StatsCard
          title="متوسط التقدّم"
          :value="`${Math.round(stats.averageProgress || 0)}%`"
          icon="chart"
          color="orange"
          subtitle="عبر جميع الدورات"
        />
        <StatsCard
          title="الدورات المكتملة"
          :value="stats.coursesCompleted || 0"
          icon="trophy"
          color="green"
          :subtitle="`${stats.coursesInProgress || 0} قيد التنفيذ`"
        />
      </div>

      <!-- Streak Card -->
      <StreakCard
        :current-streak="store.currentStreak"
        :longest-streak="store.longestStreak"
        :total-active-days="store.totalActiveDays"
      />

      <!-- Charts Row -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Progress Chart (2 cols) -->
        <div class="lg:col-span-2">
          <ProgressChart :courses="store.sortedByProgress.slice(0, 8)" />
        </div>
        
        <!-- Status Distribution (1 col) -->
        <div>
          <StatusChart
            :completed="stats.coursesCompleted || 0"
            :in-progress="stats.coursesInProgress || 0"
            :not-started="stats.coursesNotStarted || 0"
          />
        </div>
      </div>

      <!-- Activity Feed -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ActivityFeed :courses="store.courses" :max-items="5" />
        
        <!-- Quick Actions / Summary -->
        <div class="card-static p-5">
          <h3 class="text-lg font-semibold text-slate-900 dark:text-white mb-4">
            ملخّص التعلّم
          </h3>

          <div class="space-y-4">
            <!-- Progress Breakdown -->
            <div>
              <div class="flex items-center justify-between mb-2">
                <span class="text-sm text-slate-600 dark:text-slate-400">التقدّم الكلّي</span>
                <span class="text-sm font-bold text-slate-900 dark:text-white">{{ Math.round(stats.averageProgress || 0) }}%</span>
              </div>
              <div class="progress-bar h-3">
                <div 
                  class="h-full rounded-full bg-zinc-900 dark:bg-white transition-all duration-1000"
                  :style="{ width: `${stats.averageProgress || 0}%` }"
                />
              </div>
            </div>

            <!-- Status Pills -->
            <div class="flex flex-wrap gap-2">
              <RouterLink 
                to="/courses?filter=completed"
                class="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-success-50 dark:bg-success-900/20 hover:bg-success-100 dark:hover:bg-success-900/30 transition-colors"
              >
                <span class="w-2 h-2 rounded-full bg-success-500"></span>
                <span class="text-sm font-medium text-success-700 dark:text-success-400">
                  {{ stats.coursesCompleted || 0 }} مكتملة
                </span>
              </RouterLink>
              <RouterLink
                to="/courses?filter=inProgress"
                class="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
              >
                <span class="w-2 h-2 rounded-full bg-zinc-500"></span>
                <span class="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  {{ stats.coursesInProgress || 0 }} قيد التنفيذ
                </span>
              </RouterLink>
              <RouterLink
                to="/courses?filter=notStarted"
                class="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-700/50 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
              >
                <span class="w-2 h-2 rounded-full bg-slate-400"></span>
                <span class="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {{ stats.coursesNotStarted || 0 }} لم تبدأ
                </span>
              </RouterLink>
            </div>

            <!-- Call to Action -->
            <div class="mt-6 p-4 rounded-xl bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700">
              <div class="flex items-center gap-3">
                <div class="w-10 h-10 rounded-lg bg-zinc-900 dark:bg-white flex items-center justify-center flex-shrink-0">
                  <svg class="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <div>
                  <p class="font-medium text-slate-900 dark:text-white">واصل التعلّم!</p>
                  <p class="text-sm text-slate-600 dark:text-slate-400">
                    لديك {{ store.totalLectures - store.totalLecturesCompleted }} محاضرة متبقّية
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <!-- Learning Heatmap -->
      <LearningHeatmap :activity-log="store.activityLog" />
    </template>
  </div>
</template>
