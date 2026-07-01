<script setup>
import { computed } from 'vue'
import { format } from 'date-fns'
import { arSA } from 'date-fns/locale'

const props = defineProps({
  activityLog: { type: Array, default: () => [] }
})

const monthNames = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']
// Show label only on odd rows (Mon, Wed, Fri) like GitHub
const dayLabels = ['', 'ن', '', 'ر', '', 'ج', '']

function localDateStr(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const activityMap = computed(() => {
  const map = {}
  props.activityLog.forEach(e => { map[e.activityDate] = e.syncsCount })
  return map
})

const gridData = computed(() => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Align to the Sunday of the current week, then go back 52 weeks
  const currentSunday = new Date(today)
  currentSunday.setDate(today.getDate() - today.getDay())
  const startDate = new Date(currentSunday)
  startDate.setDate(currentSunday.getDate() - 52 * 7)

  const weeks = []
  const cursor = new Date(startDate)

  for (let w = 0; w < 53; w++) {
    const days = []
    let monthLabel = null

    for (let d = 0; d < 7; d++) {
      const dateStr = localDateStr(cursor)
      const isFuture = cursor > today

      if (cursor.getDate() === 1 && !isFuture) {
        monthLabel = monthNames[cursor.getMonth()]
      }

      days.push({
        date: dateStr,
        count: isFuture ? -1 : (activityMap.value[dateStr] || 0),
        isFuture,
      })

      cursor.setDate(cursor.getDate() + 1)
    }

    weeks.push({ days, monthLabel })
  }

  return weeks
})

function getCellClass(day) {
  if (day.isFuture) return 'opacity-0 pointer-events-none'
  if (day.count === 0) return 'bg-zinc-200 dark:bg-zinc-700'
  if (day.count <= 5) return 'bg-emerald-200 dark:bg-emerald-900'
  if (day.count <= 15) return 'bg-emerald-400 dark:bg-emerald-700'
  if (day.count <= 30) return 'bg-emerald-500 dark:bg-emerald-500'
  return 'bg-emerald-600 dark:bg-emerald-400'
}

function getCellTitle(day) {
  if (day.isFuture) return ''
  try {
    // Parse as local date to avoid UTC-offset tooltip shift
    const [y, m, d] = day.date.split('-').map(Number)
    const label = format(new Date(y, m - 1, d), 'd MMMM yyyy', { locale: arSA })
    return day.count === 0 ? `${label}: لا نشاط` : `${label}: ${day.count} مزامنة`
  } catch {
    return day.date
  }
}
</script>

<template>
  <div class="card-static p-5">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-lg font-semibold text-slate-900 dark:text-white">
        نشاط التعلم
      </h3>
      <span class="text-xs text-slate-500 dark:text-slate-400">آخر ٣٦٥ يوماً</span>
    </div>

    <!-- Heatmap grid (always LTR — oldest left, newest right) -->
    <div class="overflow-x-auto" dir="ltr">
      <div class="flex gap-[3px] w-max">
        <!-- Day-of-week labels column -->
        <div class="flex flex-col gap-[3px] pt-[20px] ml-1">
          <div
            v-for="(label, i) in dayLabels"
            :key="i"
            class="h-[11px] w-3 text-[9px] text-slate-400 leading-[11px]"
          >{{ label }}</div>
        </div>

        <!-- Week columns -->
        <div
          v-for="(week, wi) in gridData"
          :key="wi"
          class="flex flex-col gap-[3px]"
        >
          <!-- Month label (top of column, only if month starts here) -->
          <div class="h-[17px] text-[9px] text-slate-400 whitespace-nowrap leading-[17px]">
            {{ week.monthLabel || '' }}
          </div>

          <!-- 7 day cells -->
          <div
            v-for="(day, di) in week.days"
            :key="di"
            class="w-[11px] h-[11px] rounded-[2px] cursor-default transition-opacity"
            :class="getCellClass(day)"
            :title="getCellTitle(day)"
          />
        </div>
      </div>
    </div>

    <!-- Legend -->
    <div class="flex items-center gap-1.5 mt-3 justify-end" dir="rtl">
      <span class="text-[10px] text-slate-400">أكثر</span>
      <div class="w-[11px] h-[11px] rounded-[2px] bg-emerald-600 dark:bg-emerald-400" />
      <div class="w-[11px] h-[11px] rounded-[2px] bg-emerald-500" />
      <div class="w-[11px] h-[11px] rounded-[2px] bg-emerald-400 dark:bg-emerald-700" />
      <div class="w-[11px] h-[11px] rounded-[2px] bg-emerald-200 dark:bg-emerald-900" />
      <div class="w-[11px] h-[11px] rounded-[2px] bg-zinc-200 dark:bg-zinc-700" />
      <span class="text-[10px] text-slate-400">أقل</span>
    </div>
  </div>
</template>
