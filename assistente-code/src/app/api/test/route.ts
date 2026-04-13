import { NextResponse } from 'next/server'

export async function GET() {
    const results: Record<string, any> = {}

        // 1. Check env vars exist
        results.env = {
              ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY ? 'Set (' + process.env.ANTHROPIC_API_KEY.slice(0, 10) + '...)' : 'Missing',
              CLICKUP_API_TOKEN: process.env.CLICKUP_API_TOKEN ? 'Set (' + process.env.CLICKUP_API_TOKEN.slice(0, 10) + '...)' : 'Missing',
              CLICKUP_TEAM_ID: process.env.CLICKUP_TEAM_ID || 'Missing',
              CLICKUP_USER_ID: process.env.CLICKUP_USER_ID || 'Missing',
              GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID ? 'Set' : 'Missing',
              GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET ? 'Set' : 'Missing',
              GOOGLE_REFRESH_TOKEN: process.env.GOOGLE_REFRESH_TOKEN ? 'Set' : 'Missing',
              USER_TIMEZONE: process.env.USER_TIMEZONE || 'Missing',
        }

  // 2. Test ClickUp API
  try {
        const res = await fetch('https://api.clickup.com/api/v2/user', {
                headers: { 'Authorization': process.env.CLICKUP_API_TOKEN! }
        })
        const data = await res.json()
        results.clickup = res.ok
          ? 'OK - Conectado como: ' + (data.user?.username || data.user?.email)
                : 'ERRO ' + res.status + ': ' + JSON.stringify(data)
  } catch (e: any) {
        results.clickup = 'ERRO: ' + e.message
  }

  // 3. Test Google Calendar
  try {
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                          client_id: process.env.GOOGLE_CLIENT_ID!,
                          client_secret: process.env.GOOGLE_CLIENT_SECRET!,
                          refresh_token: process.env.GOOGLE_REFRESH_TOKEN!,
                          grant_type: 'refresh_token',
                }),
        })
        const tokenData = await tokenRes.json()
        if (tokenData.access_token) {
                const calRes = await fetch(
                          'https://www.googleapis.com/calendar/v3/calendars/primary/events?maxResults=1&timeMin=' + new Date().toISOString(),
                  { headers: { Authorization: 'Bearer ' + tokenData.access_token } }
                        )
                const calData = await calRes.json()
                results.google_calendar = calRes.ok
                  ? 'OK - Conectado'
                          : 'ERRO Calendar ' + calRes.status + ': ' + (calData.error?.message || JSON.stringify(calData))
        } else {
                results.google_calendar = 'ERRO OAuth: ' + tokenData.error + ' - ' + tokenData.error_description
        }
  } catch (e: any) {
        results.google_calendar = 'ERRO: ' + e.message
  }

  // 4. Test Anthropic
  try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
                method: 'POST',
                headers: {
                          'x-api-key': process.env.ANTHROPIC_API_KEY!,
                          'anthropic-version': '2023-06-01',
                          'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                          model: 'claude-sonnet-4-20250514',
                          max_tokens: 10,
                          messages: [{ role: 'user', content: 'Diga oi' }],
                }),
        })
        const data = await res.json()
        results.anthropic = res.ok
          ? 'OK - Claude respondeu'
                : 'ERRO ' + res.status + ': ' + (data.error?.message || JSON.stringify(data))
  } catch (e: any) {
        results.anthropic = 'ERRO: ' + e.message
  }

  return NextResponse.json(results, { status: 200 })
}
