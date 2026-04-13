const GOOGLE_CALENDAR_API = 'https://www.googleapis.com/calendar/v3'

let cachedToken: { token: string; expiresAt: number } | null = null

async function getAccessToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN!,
      grant_type: 'refresh_token',
    }),
  })

  if (!res.ok) throw new Error(`Google OAuth error: ${res.status} ${await res.text()}`)
  const data = await res.json()

  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + (data.expires_in - 60) * 1000,
  }
  return cachedToken.token
}

async function calendarFetch(path: string, options: RequestInit = {}) {
  const token = await getAccessToken()
  const res = await fetch(`${GOOGLE_CALENDAR_API}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })
  if (!res.ok) throw new Error(`Google Calendar API error: ${res.status} ${await res.text()}`)
  return res.json()
}

// ========== EVENTS ==========

export async function listEvents(options: {
  calendarId?: string
  timeMin?: string
  timeMax?: string
  maxResults?: number
  q?: string
}) {
  const calendarId = options.calendarId || 'primary'
  const params = new URLSearchParams()
  if (options.timeMin) params.append('timeMin', options.timeMin)
  if (options.timeMax) params.append('timeMax', options.timeMax)
  if (options.maxResults) params.append('maxResults', String(options.maxResults))
  if (options.q) params.append('q', options.q)
  params.append('singleEvents', 'true')
  params.append('orderBy', 'startTime')
  params.append('timeZone', process.env.USER_TIMEZONE || 'America/Recife')

  return calendarFetch(`/calendars/${encodeURIComponent(calendarId)}/events?${params}`)
}

export async function getEvent(eventId: string, calendarId = 'primary') {
  return calendarFetch(`/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`)
}

export async function createEvent(data: {
  summary: string
  description?: string
  start: { dateTime: string; timeZone?: string }
  end: { dateTime: string; timeZone?: string }
  attendees?: { email: string }[]
  reminders?: { useDefault: boolean; overrides?: { method: string; minutes: number }[] }
  calendarId?: string
}) {
  const calendarId = data.calendarId || 'primary'
  const tz = process.env.USER_TIMEZONE || 'America/Recife'

  const body = {
    summary: data.summary,
    description: data.description,
    start: { ...data.start, timeZone: data.start.timeZone || tz },
    end: { ...data.end, timeZone: data.end.timeZone || tz },
    attendees: data.attendees,
    reminders: data.reminders,
  }

  return calendarFetch(`/calendars/${encodeURIComponent(calendarId)}/events`, {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

export async function updateEvent(eventId: string, data: Record<string, any>, calendarId = 'primary') {
  return calendarFetch(`/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteEvent(eventId: string, calendarId = 'primary') {
  const token = await getAccessToken()
  const res = await fetch(
    `${GOOGLE_CALENDAR_API}/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  )
  if (!res.ok) throw new Error(`Google Calendar delete error: ${res.status}`)
  return { success: true }
}

// ========== HELPERS ==========

export function getTodayRange() {
  const tz = process.env.USER_TIMEZONE || 'America/Recife'
  const now = new Date()
  const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
  const today = formatter.format(now)
  return {
    timeMin: `${today}T00:00:00-03:00`,
    timeMax: `${today}T23:59:59-03:00`,
  }
}

export function getTomorrowRange() {
  const tz = process.env.USER_TIMEZONE || 'America/Recife'
  const tomorrow = new Date(Date.now() + 86400000)
  const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
  const day = formatter.format(tomorrow)
  return {
    timeMin: `${day}T00:00:00-03:00`,
    timeMax: `${day}T23:59:59-03:00`,
  }
}

export function getWeekRange() {
  const tz = process.env.USER_TIMEZONE || 'America/Recife'
  const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
  const now = new Date()
  const endOfWeek = new Date(now.getTime() + 7 * 86400000)
  return {
    timeMin: `${formatter.format(now)}T00:00:00-03:00`,
    timeMax: `${formatter.format(endOfWeek)}T23:59:59-03:00`,
  }
}
