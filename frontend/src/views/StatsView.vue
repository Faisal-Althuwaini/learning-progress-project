<script setup>
import { onMounted, computed } from 'vue'
import { useCourseStore } from '@/stores/courseStore'
import StatsCard from '@/components/stats/StatsCard.vue'
import ProgressChart from '@/components/stats/ProgressChart.vue'
import StatusChart from '@/components/stats/StatusChart.vue'
import LoadingSpinner from '@/components/common/LoadingSpinner.vue'

const store = useCourseStore()

onMounted(async () => {
  await Promise.all([store.fetchCourses(), store.fetchStats()])
})

const stats = computed(() => store.stats || {})
</script>

<template>
  <div class="space-y-8">
    <div>
      <h1 class="text-3xl font-bold font-display gradient-text">الإحصائيات</h1>
      <p class="text-slate-600 dark:text-slate-400 mt-1">تحليلات ومعلومات عن تقدّمك في التعلّم</p>
    </div>

    <LoadingSpinner v-if="store.loading && !store.courses.length" text="جارٍ تحميل الإحصائيات..." />

    <template v-else>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="إجمالي الدورات" :value="stats.totalCourses || store.courses.length" icon="book" color="black" />
        <StatsCard title="المحاضرات المكتملة" :value="stats.totalLecturesCompleted || 0" icon="check" color="green" />
        <StatsCard title="متوسط التقدّم" :value="`${Math.round(stats.averageProgress || 0)}%`" icon="chart" color="orange" />
        <StatsCard title="مكتملة" :value="stats.coursesCompleted || 0" icon="trophy" color="blue" />
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ProgressChart :courses="store.courses" />
        <StatusChart 
          :completed="stats.coursesCompleted || 0" 
          :in-progress="stats.coursesInProgress || 0" 
          :not-started="stats.coursesNotStarted || 0" 
        />
      </div>
    </template>
  </div>
</template>
