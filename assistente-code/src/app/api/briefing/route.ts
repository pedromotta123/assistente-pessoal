import { NextResponse } from 'next/server'
import { listEvents, getTodayRange, getTomorrowRange } from '@/lib/calendar'
import { filterTasks, CLIENT_MAP } from '@/lib/clickup'

export async function GET() {
  try {
    const todayRange = getTodayRange()
    const tomorrowRange = getTomorrowRange()
    const teamId = process.env.CLICKUP_TEAM_ID || '9011152702'
    const userId = process.env.CLICKUP_USER_ID || '88016113'

    // Busca em paralelo: eventos de hoje, amanhã, e tarefas pendentes
    const [todayEvents, tomorrowEvents, pendingTasks] = await Promise.all([
      listEvents({ timeMin: todayRange.timeMin, timeMax: todayRange.timeMax }).catch(() => ({ items: [] })),
      listEvents({ timeMin: tomorrowRange.timeMin, timeMax: tomorrowRange.timeMax }).catch(() => ({ items: [] })),
      filterTasks(teamId, {
        statuses: ['a executar', 'em execução'],
        assignees: [Number(userId)],
        include_closed: false,
      }).catch(() => ({ tasks: [] })),
    ])

    // Organiza tarefas por cliente
    const tasksByClient: Record<string, any[]> = {}
    for (const task of pendingTasks.tasks || []) {
      const listName = task.list?.name || 'Sem lista'
      if (!tasksByClient[listName]) tasksByClient[listName] = []
      tasksByClient[listName].push({
        id: task.id,
        name: task.name,
        status: task.status?.status,
        due_date: task.due_date,
        url: task.url,
      })
    }

    return NextResponse.json({
      today: {
        date: new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Recife', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
        events: (todayEvents.items || []).map((e: any) => ({
          summary: e.summary,
          start: e.start?.dateTime || e.start?.date,
          end: e.end?.dateTime || e.end?.date,
          location: e.location,
          hangoutLink: e.hangoutLink,
        })),
      },
      tomorrow: {
        events: (tomorrowEvents.items || []).map((e: any) => ({
          summary: e.summary,
          start: e.start?.dateTime || e.start?.date,
          end: e.end?.dateTime || e.end?.date,
        })),
      },
      tasks: {
        total: (pendingTasks.tasks || []).length,
        byClient: tasksByClient,
      },
      clients: Object.keys(CLIENT_MAP),
    })
  } catch (error: any) {
    console.error('Briefing error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
