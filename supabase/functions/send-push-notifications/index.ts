// ============================================
// Supabase Edge Function: Send Push Notifications via FCM V1 API
// Sends personalized course progress reminders
//
// This function can be:
// 1. Pasted directly into Supabase Dashboard Edge Functions UI
// 2. Scheduled via pg_cron (like your email reminders)
// ============================================

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// ============================================
// TYPE DEFINITIONS
// ============================================

interface PushSubscription {
  id: number
  device_id: string
  fcm_token: string
  is_active: boolean
}

interface Course {
  title: string
  total_lectures: number
  completed_lectures: number
  progress_percentage: number
}

interface ServiceAccountCredentials {
  client_email: string
  private_key: string
  token_uri: string
}

// ============================================
// CORS HEADERS
// ============================================
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

// ============================================
// MOTIVATIONAL MESSAGES
// ============================================
const emojis = ['🚀', '💪', '🔥', '⭐', '🎯', '✨', '🏆', '📚', '💡', '🌟']

function getMotivationalMessage(course: Course): { title: string; body: string } {
  const remaining = course.total_lectures - course.completed_lectures
  const progress = course.progress_percentage
  const emoji = emojis[Math.floor(Math.random() * emojis.length)]
  
  const truncate = (str: string, len: number) => 
    str.length > len ? str.slice(0, len - 3) + '...' : str

  if (remaining === 1) {
    return {
      title: `Just 1 lecture left! ${emoji}`,
      body: `You're so close to finishing "${truncate(course.title, 40)}"!`
    }
  } else if (remaining <= 3) {
    return {
      title: `${remaining} lectures to go! ${emoji}`,
      body: `Almost there! "${truncate(course.title, 35)}" is waiting.`
    }
  } else if (progress >= 75) {
    return {
      title: `Keep up the momentum! ${emoji}`,
      body: `${progress}% done with "${truncate(course.title, 35)}". Let's hit 100%!`
    }
  } else if (progress >= 50) {
    return {
      title: `You're halfway there! ${emoji}`,
      body: `${remaining} lectures left in "${truncate(course.title, 35)}".`
    }
  } else {
    return {
      title: `Time to learn! ${emoji}`,
      body: `Continue "${truncate(course.title, 40)}". Every lecture counts!`
    }
  }
}

// ============================================
// GET GOOGLE ACCESS TOKEN
// FCM V1 API requires OAuth2 authentication
// ============================================
async function getAccessToken(credentials: ServiceAccountCredentials): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const expiry = now + 3600 // 1 hour

  // Create JWT header
  const header = {
    alg: 'RS256',
    typ: 'JWT'
  }

  // Create JWT claims
  const claims = {
    iss: credentials.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: credentials.token_uri,
    iat: now,
    exp: expiry
  }

  // Encode header and claims
  const encodedHeader = base64UrlEncode(JSON.stringify(header))
  const encodedClaims = base64UrlEncode(JSON.stringify(claims))
  const signatureInput = `${encodedHeader}.${encodedClaims}`

  // Sign the JWT
  const signature = await signJwt(signatureInput, credentials.private_key)
  const jwt = `${signatureInput}.${signature}`

  // Exchange JWT for access token
  const response = await fetch(credentials.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`
  })

  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to get access token: ${error}`)
  }

  const data = await response.json()
  return data.access_token
}

// ============================================
// SIGN JWT WITH RSA-SHA256
// ============================================
async function signJwt(input: string, privateKeyPem: string): Promise<string> {
  // Remove PEM headers and decode
  const pemContents = privateKeyPem
    .replace('-----BEGIN PRIVATE KEY-----', '')
    .replace('-----END PRIVATE KEY-----', '')
    .replace(/\n/g, '')

  const binaryKey = Uint8Array.from(atob(pemContents), c => c.charCodeAt(0))

  // Import the private key
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    binaryKey,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  )

  // Sign the input
  const encoder = new TextEncoder()
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    encoder.encode(input)
  )

  return base64UrlEncode(new Uint8Array(signature))
}

// ============================================
// BASE64 URL ENCODING
// ============================================
function base64UrlEncode(data: string | Uint8Array): string {
  let base64: string
  
  if (typeof data === 'string') {
    base64 = btoa(data)
  } else {
    let binary = ''
    for (const byte of data) {
      binary += String.fromCharCode(byte)
    }
    base64 = btoa(binary)
  }
  
  return base64
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

// ============================================
// SEND FCM NOTIFICATION
// ============================================
async function sendFcmNotification(
  token: string,
  title: string,
  body: string,
  accessToken: string,
  projectId: string
): Promise<{ success: boolean; error?: string }> {
  const url = `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`
  
  const message = {
    message: {
      token: token,
      notification: {
        title: title,
        body: body
      },
      webpush: {
        notification: {
          icon: '/favicon.svg',
          badge: '/favicon.svg',
          vibrate: [100, 50, 100],
          requireInteraction: false
        },
        fcm_options: {
          link: '/'
        }
      }
    }
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(message)
    })

    if (response.ok) {
      return { success: true }
    }

    const error = await response.json()
    
    // Check if token is invalid/expired
    if (error.error?.details?.some((d: any) => 
      d['@type']?.includes('BadRequest') || 
      error.error?.code === 404 ||
      error.error?.code === 400
    )) {
      return { success: false, error: 'INVALID_TOKEN' }
    }

    return { success: false, error: JSON.stringify(error) }
  } catch (err) {
    return { success: false, error: err.message }
  }
}

// ============================================
// MAIN HANDLER
// ============================================
Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Get environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    
    // Firebase Service Account credentials (stored as secrets)
    const fcmProjectId = Deno.env.get('FCM_PROJECT_ID')
    const fcmClientEmail = Deno.env.get('FCM_CLIENT_EMAIL')
    const fcmPrivateKey = Deno.env.get('FCM_PRIVATE_KEY')?.replace(/\\n/g, '\n')

    if (!fcmProjectId || !fcmClientEmail || !fcmPrivateKey) {
      throw new Error('FCM credentials not configured')
    }

    // Initialize Supabase client
    const supabase = createClient(supabaseUrl, supabaseServiceKey)

    // Get OAuth access token for FCM
    console.log('[FCM] Getting access token...')
    const accessToken = await getAccessToken({
      client_email: fcmClientEmail,
      private_key: fcmPrivateKey,
      token_uri: 'https://oauth2.googleapis.com/token'
    })

    // Fetch active push subscriptions
    console.log('[FCM] Fetching subscriptions...')
    const { data: subscriptions, error: subError } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('is_active', true)

    if (subError) throw new Error(`DB error: ${subError.message}`)

    if (!subscriptions || subscriptions.length === 0) {
      return new Response(
        JSON.stringify({ success: true, message: 'No active subscriptions', sent: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`[FCM] Found ${subscriptions.length} subscription(s)`)

    // Get course progress
    const { data: courses, error: courseError } = await supabase
      .from('courses')
      .select('title, total_lectures, completed_lectures, progress_percentage')
      .lt('progress_percentage', 100)
      .gt('progress_percentage', 0)
      .order('progress_percentage', { ascending: false })
      .limit(1)

    if (courseError) throw new Error(`Course DB error: ${courseError.message}`)

    // Generate notification content
    let notification: { title: string; body: string }
    if (!courses || courses.length === 0) {
      notification = {
        title: 'Ready to learn? 📚',
        body: 'Start a new course today!'
      }
    } else {
      notification = getMotivationalMessage(courses[0])
    }

    // Send notifications
    const results = { sent: 0, failed: 0, invalidTokens: [] as number[] }

    for (const sub of subscriptions as PushSubscription[]) {
      const result = await sendFcmNotification(
        sub.fcm_token,
        notification.title,
        notification.body,
        accessToken,
        fcmProjectId
      )

      if (result.success) {
        results.sent++
      } else if (result.error === 'INVALID_TOKEN') {
        results.invalidTokens.push(sub.id)
        results.failed++
      } else {
        console.error(`[FCM] Failed for ${sub.device_id}:`, result.error)
        results.failed++
      }
    }

    // Deactivate invalid tokens
    if (results.invalidTokens.length > 0) {
      await supabase
        .from('push_subscriptions')
        .update({ is_active: false })
        .in('id', results.invalidTokens)
    }

    console.log(`[FCM] Done: ${results.sent} sent, ${results.failed} failed`)

    return new Response(
      JSON.stringify({
        success: true,
        sent: results.sent,
        failed: results.failed,
        invalidTokensRemoved: results.invalidTokens.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('[FCM] Error:', error)
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
