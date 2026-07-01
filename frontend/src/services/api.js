import { supabase } from './supabase'

// Course API methods using Supabase
export const courseApi = {
  /**
   * Get all courses (basic info)
   * Sorted by lastScrapedAt descending
   * @returns {Promise<Array>} List of courses
   */
  async getCourses() {
    const { data, error } = await supabase
      .from('courses')
      .select('id, course_id, title, url, total_lectures, completed_lectures, progress_percentage, last_scraped_at, created_at, updated_at')
      .order('last_scraped_at', { ascending: false, nullsFirst: false })

    if (error) throw new Error(error.message)
    
    // Transform to camelCase for frontend compatibility
    return data.map(course => ({
      id: course.id,
      courseId: course.course_id,
      title: course.title,
      url: course.url,
      totalLectures: course.total_lectures,
      completedLectures: course.completed_lectures,
      progressPercentage: course.progress_percentage,
      lastScrapedAt: course.last_scraped_at,
      createdAt: course.created_at,
      updatedAt: course.updated_at
    }))
  },

  /**
   * Get course by database ID (with full details including sections and lectures)
   * @param {number} id - Database ID
   * @returns {Promise<Object>} Course with sections and lectures
   */
  async getCourseById(id) {
    // Get course with sections and lectures
    const { data: course, error: courseError } = await supabase
      .from('courses')
      .select('*')
      .eq('id', id)
      .single()

    if (courseError) throw new Error(courseError.message)

    // Get sections for this course
    const { data: sections, error: sectionsError } = await supabase
      .from('sections')
      .select('*')
      .eq('course_id', id)
      .order('section_order', { ascending: true })

    if (sectionsError) throw new Error(sectionsError.message)

    // Get lectures for all sections
    const sectionIds = sections.map(s => s.id)
    let lectures = []
    
    if (sectionIds.length > 0) {
      const { data: lecturesData, error: lecturesError } = await supabase
        .from('lectures')
        .select('*')
        .in('section_id', sectionIds)
        .order('lecture_order', { ascending: true })

      if (lecturesError) throw new Error(lecturesError.message)
      lectures = lecturesData
    }

    // Group lectures by section and transform to camelCase
    const sectionsWithLectures = sections.map(section => ({
      id: section.id,
      title: section.title,
      sectionOrder: section.section_order,
      totalLectures: section.total_lectures,
      completedLectures: section.completed_lectures,
      createdAt: section.created_at,
      updatedAt: section.updated_at,
      lectures: lectures
        .filter(l => l.section_id === section.id)
        .map(lecture => ({
          id: lecture.id,
          title: lecture.title,
          lectureOrder: lecture.lecture_order,
          duration: lecture.duration,
          completed: lecture.completed,
          completedAt: lecture.completed_at,
          createdAt: lecture.created_at,
          updatedAt: lecture.updated_at
        }))
    }))

    return {
      id: course.id,
      courseId: course.course_id,
      title: course.title,
      url: course.url,
      totalLectures: course.total_lectures,
      completedLectures: course.completed_lectures,
      progressPercentage: course.progress_percentage,
      lastScrapedAt: course.last_scraped_at,
      createdAt: course.created_at,
      updatedAt: course.updated_at,
      sections: sectionsWithLectures
    }
  },

  /**
   * Get course by Udemy course ID
   * @param {string} courseId - Udemy course ID (URL slug)
   * @returns {Promise<Object>} Course with sections and lectures
   */
  async getCourseByCourseId(courseId) {
    const { data: course, error } = await supabase
      .from('courses')
      .select('id')
      .eq('course_id', courseId)
      .single()

    if (error) throw new Error(error.message)
    
    return this.getCourseById(course.id)
  },

  /**
   * Save or update course (used by extension)
   * @param {Object} courseData - Course data from extension
   * @returns {Promise<Object>} Saved course
   */
  async saveOrUpdateCourse(courseData) {
    // Use the database function for upsert with sections/lectures
    const { data, error } = await supabase.rpc('upsert_course', {
      p_course_id: courseData.courseId,
      p_title: courseData.title,
      p_url: courseData.url,
      p_total_lectures: courseData.totalLectures,
      p_completed_lectures: courseData.completedLectures,
      p_progress_percentage: courseData.progressPercentage,
      p_sections: courseData.sections || []
    })

    if (error) throw new Error(error.message)
    return data
  },

  /**
   * Update course
   * @param {number} id - Database ID
   * @param {Object} data - Course data
   * @returns {Promise<Object>} Updated course
   */
  async updateCourse(id, courseData) {
    const { data, error } = await supabase
      .from('courses')
      .update({
        title: courseData.title,
        url: courseData.url,
        total_lectures: courseData.totalLectures,
        completed_lectures: courseData.completedLectures,
        progress_percentage: courseData.progressPercentage
      })
      .eq('id', id)
      .select()
      .single()

    if (error) throw new Error(error.message)
    
    return {
      id: data.id,
      courseId: data.course_id,
      title: data.title,
      url: data.url,
      totalLectures: data.total_lectures,
      completedLectures: data.completed_lectures,
      progressPercentage: data.progress_percentage,
      lastScrapedAt: data.last_scraped_at,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    }
  },

  /**
   * Delete course (cascade deletes sections and lectures)
   * @param {number} id - Database ID
   * @returns {Promise<void>}
   */
  async deleteCourse(id) {
    const { error } = await supabase
      .from('courses')
      .delete()
      .eq('id', id)

    if (error) throw new Error(error.message)
  },

  /**
   * Get aggregated statistics
   * @returns {Promise<Object>} Statistics data
   */
  async getStats() {
    const { data, error } = await supabase.rpc('get_stats')

    if (error) throw new Error(error.message)
    
    // Transform field names to match what the dashboard expects
    return {
      totalCourses: data.totalCourses || 0,
      totalLecturesCompleted: data.completedLectures || 0,
      totalLectures: data.totalLectures || 0,
      coursesCompleted: data.completedCourses || 0,
      coursesInProgress: data.inProgressCourses || 0,
      coursesNotStarted: data.notStartedCourses || 0,
      averageProgress: data.averageProgress || 0
    }
  },

  /**
   * Get recently updated courses
   * @returns {Promise<Array>} Last 5 updated courses
   */
  async getRecentCourses() {
    const { data, error } = await supabase
      .from('courses')
      .select('id, course_id, title, url, total_lectures, completed_lectures, progress_percentage, last_scraped_at, updated_at')
      .order('updated_at', { ascending: false })
      .limit(5)

    if (error) throw new Error(error.message)
    
    return data.map(course => ({
      id: course.id,
      courseId: course.course_id,
      title: course.title,
      url: course.url,
      totalLectures: course.total_lectures,
      completedLectures: course.completed_lectures,
      progressPercentage: course.progress_percentage,
      lastScrapedAt: course.last_scraped_at,
      updatedAt: course.updated_at
    }))
  },

  /**
   * Get activity log for the heatmap and streak (last N days)
   * @param {number} days - Number of days to fetch (default 365)
   * @returns {Promise<Array>} Activity entries
   */
  async getActivityLog(days = 365) {
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    const startStr = startDate.toISOString().split('T')[0]

    const { data, error } = await supabase
      .from('activity_log')
      .select('activity_date, syncs_count')
      .gte('activity_date', startStr)
      .order('activity_date', { ascending: true })

    if (error) throw new Error(error.message)

    return data.map(entry => ({
      activityDate: entry.activity_date,
      syncsCount: entry.syncs_count
    }))
  },

  /**
   * Get progress history for a course
   * Note: This is simplified - you may want to add a progress_history table for tracking over time
   * @param {number} id - Database ID
   * @returns {Promise<Object>} Progress history
   */
  async getProgressHistory(id) {
    const course = await this.getCourseById(id)
    
    // For now, return current progress as single data point
    // You can extend this by adding a progress_history table
    return {
      courseId: course.id,
      courseName: course.title,
      currentProgress: course.progressPercentage,
      snapshots: [
        {
          date: course.lastScrapedAt || course.updatedAt,
          progress: course.progressPercentage,
          completedLectures: course.completedLectures,
          totalLectures: course.totalLectures
        }
      ]
    }
  }
}

export default courseApi
