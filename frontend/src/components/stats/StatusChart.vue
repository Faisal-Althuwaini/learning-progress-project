<script setup>
import { computed, ref, onMounted } from 'vue'
import { Doughnut } from 'vue-chartjs'
import {
  Chart as ChartJS,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js'

ChartJS.register(Title, Tooltip, Legend, ArcElement)

const props = defineProps({
  completed: {
    type: Number,
    default: 0
  },
  inProgress: {
    type: Number,
    default: 0
  },
  notStarted: {
    type: Number,
    default: 0
  }
})

const chartReady = ref(false)

onMounted(() => {
  chartReady.value = true
})

const total = computed(() => props.completed + props.inProgress + props.notStarted)

const chartData = computed(() => ({
  labels: ['مكتملة', 'قيد التنفيذ', 'لم تبدأ'],
  datasets: [
    {
      data: [props.completed, props.inProgress, props.notStarted],
      backgroundColor: [
        'rgba(63, 63, 70, 0.95)',    // zinc-600 - completed (darkest)
        'rgba(113, 113, 122, 0.9)',  // zinc-500 - in progress
        'rgba(161, 161, 170, 0.7)',  // zinc-400 - not started (lightest)
      ],
      borderColor: [
        'rgb(82, 82, 91)',           // zinc-600
        'rgb(113, 113, 122)',        // zinc-500
        'rgb(161, 161, 170)',        // zinc-400
      ],
      borderWidth: 2,
      hoverOffset: 8,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '70%',
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        padding: 20,
        usePointStyle: true,
        pointStyle: 'circle',
        color: '#64748b',
        font: {
          size: 12,
        },
      },
    },
    tooltip: {
      backgroundColor: 'rgba(15, 23, 42, 0.9)',
      titleColor: '#fff',
      bodyColor: '#e2e8f0',
      padding: 12,
      borderColor: 'rgba(148, 163, 184, 0.2)',
      borderWidth: 1,
      cornerRadius: 8,
      callbacks: {
        label: (context) => {
          const value = context.raw
          const percentage = total.value > 0 ? Math.round((value / total.value) * 100) : 0
          return `${context.label}: ${value} (${percentage}%)`
        },
      },
    },
  },
  animation: {
    animateRotate: true,
    animateScale: true,
    duration: 1000,
    easing: 'easeOutQuart',
  },
}
</script>

<template>
  <div class="card-static p-5">
    <h3 class="text-lg font-semibold text-slate-900 dark:text-white mb-4">
      توزيع حالة الدورات
    </h3>
    <div class="relative h-64">
      <Doughnut 
        v-if="chartReady && total > 0"
        :data="chartData" 
        :options="chartOptions"
      />
      <!-- Center Text -->
      <div 
        v-if="total > 0"
        class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
        style="top: -20px"
      >
        <span class="text-3xl font-bold text-slate-900 dark:text-white font-display">
          {{ total }}
        </span>
        <span class="text-sm text-slate-500 dark:text-slate-400">
          إجمالي الدورات
        </span>
      </div>
      <div 
        v-else
        class="absolute inset-0 flex items-center justify-center text-slate-500 dark:text-slate-400"
      >
        لا توجد دورات مضافة بعد
      </div>
    </div>
  </div>
</template>
