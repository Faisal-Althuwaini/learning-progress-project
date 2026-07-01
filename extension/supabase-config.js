// Supabase Configuration for Browser Extension
// This file reads from env.js - copy env.example.js to env.js and add your credentials

// Simple Supabase client for browser extension (no npm dependencies)
const supabaseClient = {
  url: typeof ENV !== 'undefined' ? ENV.SUPABASE_URL : '',
  key: typeof ENV !== 'undefined' ? ENV.SUPABASE_ANON_KEY : '',

  // Check if configured
  isConfigured() {
    return this.url && this.key && !this.url.includes('YOUR_PROJECT_ID')
  },

  // Generic fetch helper
  async fetch(endpoint, options = {}) {
    if (!this.isConfigured()) {
      throw new Error('Supabase not configured. Copy env.example.js to env.js and add your credentials.')
    }
    
    const url = `${this.url}/rest/v1/${endpoint}`
    const headers = {
      'apikey': this.key,
      'Authorization': `Bearer ${this.key}`,
      'Content-Type': 'application/json',
      'Prefer': options.prefer || 'return=representation',
      ...options.headers
    }

    const response = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || `HTTP ${response.status}`)
    }

    return response.json()
  },

  // Call RPC function
  async rpc(functionName, params = {}) {
    if (!this.isConfigured()) {
      throw new Error('Supabase not configured. Copy env.example.js to env.js and add your credentials.')
    }
    
    const url = `${this.url}/rest/v1/rpc/${functionName}`
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'apikey': this.key,
        'Authorization': `Bearer ${this.key}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(params)
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.message || `HTTP ${response.status}`)
    }

    return response.json()
  },

  // Save or update course
  async upsertCourse(courseData) {
    return this.rpc('upsert_course', {
      p_course_id: courseData.courseId,
      p_title: courseData.title,
      p_url: courseData.url,
      p_total_lectures: courseData.totalLectures,
      p_completed_lectures: courseData.completedLectures,
      p_progress_percentage: courseData.progressPercentage,
      p_sections: courseData.sections || []
    })
  },

  // Get all courses
  async getCourses() {
    return this.fetch('courses?order=last_scraped_at.desc.nullslast')
  },

  // Get stats
  async getStats() {
    return this.rpc('get_stats')
  }
}

// Export for use in content.js and popup.js
window.supabaseClient = supabaseClient
