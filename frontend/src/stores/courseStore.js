import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { courseApi } from '@/services/api'
import { useToast } from 'vue-toastification'

export const useCourseStore = defineStore('courses', () => {
  const toast = useToast()

  // State
  const courses = ref([])
  const currentCourse = ref(null)
  const stats = ref(null)
  const activityLog = ref([])
  const loading = ref(false)
  const error = ref(null)

  // Getters
  const completedCourses = computed(() => 
    courses.value.filter(course => course.progressPercentage === 100)
  )

  const inProgressCourses = computed(() => 
    courses.value.filter(course => course.progressPercentage > 0 && course.progressPercentage < 100)
  )

  const notStartedCourses = computed(() => 
    courses.value.filter(course => course.progressPercentage === 0)
  )

  const totalLecturesCompleted = computed(() => 
    courses.value.reduce((sum, course) => sum + (course.completedLectures || 0), 0)
  )

  const totalLectures = computed(() => 
    courses.value.reduce((sum, course) => sum + (course.totalLectures || 0), 0)
  )

  const averageProgress = computed(() => {
    if (courses.value.length === 0) return 0
    const total = courses.value.reduce((sum, course) => sum + (course.progressPercentage || 0), 0)
    return Math.round(total / courses.value.length)
  })

  const sortedByProgress = computed(() => 
    [...courses.value].sort((a, b) => b.progressPercentage - a.progressPercentage)
  )

  const sortedByRecentUpdate = computed(() =>
    [...courses.value].sort((a, b) =>
      new Date(b.lastScrapedAt || b.updatedAt) - new Date(a.lastScrapedAt || a.updatedAt)
    )
  )

  function localDateStr(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  }

  const currentStreak = computed(() => {
    if (!activityLog.value.length) return 0
    const dates = new Set(activityLog.value.map(e => e.activityDate))
    const check = new Date()
    check.setHours(0, 0, 0, 0)
    // Allow streak to still be "alive" if today has no activity yet but yesterday does
    if (!dates.has(localDateStr(check))) {
      check.setDate(check.getDate() - 1)
      if (!dates.has(localDateStr(check))) return 0
    }
    let streak = 0
    while (dates.has(localDateStr(check))) {
      streak++
      check.setDate(check.getDate() - 1)
    }
    return streak
  })

  const longestStreak = computed(() => {
    if (!activityLog.value.length) return 0
    const sorted = [...activityLog.value].map(e => e.activityDate).sort()
    let longest = 1, current = 1
    for (let i = 1; i < sorted.length; i++) {
      const diff = (new Date(sorted[i]) - new Date(sorted[i - 1])) / 86400000
      current = diff === 1 ? current + 1 : 1
      if (current > longest) longest = current
    }
    return longest
  })

  const totalActiveDays = computed(() => activityLog.value.length)

  // Actions
  async function fetchCourses() {
    loading.value = true
    error.value = null
    try {
      courses.value = await courseApi.getCourses()
    } catch (err) {
      error.value = err.message || 'فشل في جلب الدورات'
      toast.error('فشل تحميل الدورات')
      console.error('Error fetching courses:', err)
    } finally {
      loading.value = false
    }
  }

  async function fetchCourseById(id) {
    loading.value = true
    error.value = null
    try {
      currentCourse.value = await courseApi.getCourseById(id)
      return currentCourse.value
    } catch (err) {
      error.value = err.message || 'فشل في جلب الدورة'
      toast.error('فشل تحميل تفاصيل الدورة')
      console.error('Error fetching course:', err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchStats() {
    try {
      stats.value = await courseApi.getStats()
    } catch (err) {
      console.error('Error fetching stats:', err)
    }
  }

  async function fetchActivityLog() {
    try {
      activityLog.value = await courseApi.getActivityLog()
    } catch (err) {
      console.error('Error fetching activity log:', err)
    }
  }

  async function deleteCourse(id) {
    try {
      await courseApi.deleteCourse(id)
      courses.value = courses.value.filter(course => course.id !== id)
      toast.success('تم حذف الدورة بنجاح')
    } catch (err) {
      toast.error('فشل حذف الدورة')
      console.error('Error deleting course:', err)
      throw err
    }
  }

  async function refreshCourses() {
    await Promise.all([fetchCourses(), fetchStats()])
    toast.info('تم تحديث البيانات')
  }

  function clearCurrentCourse() {
    currentCourse.value = null
  }

  function clearError() {
    error.value = null
  }

  return {
    // State
    courses,
    currentCourse,
    stats,
    activityLog,
    loading,
    error,
    // Getters
    completedCourses,
    inProgressCourses,
    notStartedCourses,
    totalLecturesCompleted,
    totalLectures,
    averageProgress,
    sortedByProgress,
    sortedByRecentUpdate,
    currentStreak,
    longestStreak,
    totalActiveDays,
    // Actions
    fetchCourses,
    fetchCourseById,
    fetchStats,
    fetchActivityLog,
    deleteCourse,
    refreshCourses,
    clearCurrentCourse,
    clearError,
  }
})
