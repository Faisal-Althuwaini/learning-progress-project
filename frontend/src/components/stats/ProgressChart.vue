<script setup>
import { computed, ref, onMounted } from 'vue'
import { Bar } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  BarElement,
  CategoryScale,
  LinearScale,
} from 'chart.js'

ChartJS.register(Title, Tooltip, Legend, BarElement, CategoryScale, LinearScale)

const props = defineProps({
  courses: {
    type: Array,
    required: true,
    default: () => []
  },
  maxItems: {
    type: Number,
    default: 10
  }
})

const chartReady = ref(false)

onMounted(() => {
  chartReady.value = true
})

const truncateTitle = (title, maxLength = 25) => {
  if (!title) return ''
  return title.length > maxLength ? title.substring(0, maxLength) + '...' : title
}

const chartData = computed(() => {
  const sortedCourses = [...props.courses]
    .sort((a, b) => b.progressPercentage - a.progressPercentage)
    .slice(0, props.maxItems)

  return {
    labels: sortedCourses.map(c => truncateTitle(c.title)),
    datasets: [
      {
        label: 'التقدّم',
        data: sortedCourses.map(c => c.progressPercentage),
        backgroundColor: sortedCourses.map(c => {
          if (c.progressPercentage >= 70) return 'rgba(63, 63, 70, 0.95)'    // zinc-600 (darkest)
          if (c.progressPercentage >= 30) return 'rgba(113, 113, 122, 0.9)'  // zinc-500
          return 'rgba(161, 161, 170, 0.8)'                                   // zinc-400 (lightest)
        }),
        borderColor: sortedCourses.map(c => {
          if (c.progressPercentage >= 70) return 'rgb(82, 82, 91)'
          if (c.progressPercentage >= 30) return 'rgb(113, 113, 122)'
          return 'rgb(161, 161, 170)'
        }),
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      },
    ],
  }
})

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  indexAxis: 'y',
  plugins: {
    legend: {
      display: false,
    },
    tooltip: {
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      titleColor: '#fff',
      bodyColor: '#e2e8f0',
      padding: 12,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      borderWidth: 1,
      cornerRadius: 8,
      displayColors: false,
      callbacks: {
        label: (context) => {
          const course = props.courses[context.dataIndex]
          return [
            `التقدّم: ${context.raw}%`,
            `المحاضرات: ${course?.completedLectures || 0}/${course?.totalLectures || 0}`
          ]
        },
      },
    },
  },
  scales: {
    x: {
      min: 0,
      max: 100,
      grid: {
        color: 'rgba(148, 163, 184, 0.1)',
        drawBorder: false,
      },
      ticks: {
        callback: (value) => `${value}%`,
        color: '#94a3b8',
        font: {
          size: 11,
        },
      },
    },
    y: {
      grid: {
        display: false,
      },
      ticks: {
        color: '#64748b',
        font: {
          size: 12,
        },
      },
    },
  },
  animation: {
    duration: 1000,
    easing: 'easeOutQuart',
  },
}
</script>

<template>
  <div class="card-static p-5">
    <h3 class="text-lg font-semibold text-slate-900 dark:text-white mb-4">
      نظرة عامة على تقدّم الدورات
    </h3>
    <div class="relative" :style="{ height: `${Math.max(courses.length * 40, 200)}px`, minHeight: '200px' }">
      <Bar 
        v-if="chartReady && courses.length > 0"
        :data="chartData" 
        :options="chartOptions"
      />
      <div 
        v-else-if="courses.length === 0"
        class="absolute inset-0 flex items-center justify-center text-slate-500 dark:text-slate-400"
      >
        لا توجد بيانات دورات
      </div>
    </div>
  </div>
</template>
