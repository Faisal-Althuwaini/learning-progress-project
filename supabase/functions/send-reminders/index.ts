// Supabase Edge Function: Daily Course Reminder Emails
// Sends email reminders for incomplete courses

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// Types
interface Course {
  title: string
  progress_percentage: number
  url: string | null
}

interface EmailPayload {
  from: string
  to: string
  subject: string
  html: string
}

// CORS headers for the function
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client with service role key
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const resendApiKey = Deno.env.get('RESEND_API_KEY')
    const reminderEmail = Deno.env.get('REMINDER_EMAIL')

    // Validate required environment variables
    if (!resendApiKey) {
      throw new Error('RESEND_API_KEY is not configured')
    }
    if (!reminderEmail) {
      throw new Error('REMINDER_EMAIL is not configured')
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Fetch all in-progress courses (started but not completed)
    const { data: courses, error } = await supabase
      .from('courses')
      .select('title, progress_percentage, url')
      .lt('progress_percentage', 100)
      .gt('progress_percentage', 0)
      .order('progress_percentage', { ascending: false })

    if (error) {
      throw new Error(`Database error: ${error.message}`)
    }

    // If no incomplete courses, return early
    if (!courses || courses.length === 0) {
      console.log('No in-progress courses found')
      return new Response(
        JSON.stringify({ success: true, message: 'No courses to remind about' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Build the email HTML
    const emailHtml = buildEmailHtml(courses)

    // Send email via Resend
    const emailPayload: EmailPayload = {
      from: 'Udemy Tracker <onboarding@resend.dev>', // Change to your verified domain
      to: reminderEmail,
      subject: `📚 Daily Reminder: ${courses.length} course${courses.length > 1 ? 's' : ''} waiting for you!`,
      html: emailHtml,
    }

    const resendResponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(emailPayload),
    })

    if (!resendResponse.ok) {
      const errorText = await resendResponse.text()
      throw new Error(`Resend API error: ${errorText}`)
    }

    const resendData = await resendResponse.json()
    console.log(`Email sent successfully! ID: ${resendData.id}`)

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Reminder sent for ${courses.length} course(s)`,
        emailId: resendData.id 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error sending reminder:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})

/**
 * Build a beautiful HTML email with course reminders
 */
function buildEmailHtml(courses: Course[]): string {
  const courseRows = courses.map(course => {
    const remaining = 100 - course.progress_percentage
    const progressColor = course.progress_percentage >= 75 ? '#10b981' : 
                          course.progress_percentage >= 50 ? '#f59e0b' : '#ef4444'
    
    return `
      <tr>
        <td style="padding: 16px; border-bottom: 1px solid #e5e7eb;">
          <div style="font-weight: 600; color: #1f2937; margin-bottom: 4px;">
            ${escapeHtml(course.title)}
          </div>
          ${course.url ? `<a href="${escapeHtml(course.url)}" style="color: #6366f1; text-decoration: none; font-size: 14px;">Continue Learning →</a>` : ''}
        </td>
        <td style="padding: 16px; border-bottom: 1px solid #e5e7eb; text-align: center; white-space: nowrap;">
          <div style="display: inline-block; background: #f3f4f6; border-radius: 9999px; padding: 4px 12px;">
            <span style="color: ${progressColor}; font-weight: 700;">${course.progress_percentage}%</span>
          </div>
        </td>
        <td style="padding: 16px; border-bottom: 1px solid #e5e7eb; text-align: right; color: #6b7280;">
          Only <strong style="color: #1f2937;">${remaining}%</strong> left!
        </td>
      </tr>
    `
  }).join('')

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f9fafb;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    
    <!-- Header -->
    <div style="text-align: center; margin-bottom: 32px;">
      <div style="font-size: 48px; margin-bottom: 16px;">📚</div>
      <h1 style="margin: 0; color: #1f2937; font-size: 24px; font-weight: 700;">
        Don't Forget Your Courses!
      </h1>
      <p style="margin: 8px 0 0 0; color: #6b7280; font-size: 16px;">
        You're making great progress. Keep it up! 💪
      </p>
    </div>

    <!-- Course Table -->
    <div style="background: white; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); overflow: hidden;">
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f9fafb;">
            <th style="padding: 12px 16px; text-align: left; font-weight: 600; color: #374151; font-size: 14px;">Course</th>
            <th style="padding: 12px 16px; text-align: center; font-weight: 600; color: #374151; font-size: 14px;">Progress</th>
            <th style="padding: 12px 16px; text-align: right; font-weight: 600; color: #374151; font-size: 14px;">Remaining</th>
          </tr>
        </thead>
        <tbody>
          ${courseRows}
        </tbody>
      </table>
    </div>

    <!-- Footer -->
    <div style="text-align: center; margin-top: 32px; color: #9ca3af; font-size: 14px;">
      <p style="margin: 0;">
        You have <strong style="color: #6366f1;">${courses.length}</strong> course${courses.length > 1 ? 's' : ''} in progress.
      </p>
      <p style="margin: 8px 0 0 0;">
        Keep learning and stay consistent! 🚀
      </p>
    </div>

  </div>
</body>
</html>
  `
}

/**
 * Escape HTML special characters to prevent XSS
 */
function escapeHtml(text: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }
  return text.replace(/[&<>"']/g, char => map[char])
}
