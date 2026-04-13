import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'
import { buildSystemPrompt, ASSISTANT_TOOLS } from '@/lib/assistant-context'
import {
  getTask, createTask, updateTask, searchTasks,
  getListTasks, filterTasks, findClientByName, findClientByPrefix, CLIENT_MAP
} from '@/lib/clickup'
import {
  listEvents, createEvent, getTodayRange, getTomorrowRange, getWeekRange
} from '@/lib/calendar'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })

// Executa uma tool call e retorna o resultado
async function executeTool(name: string, input: Record<string, any>): Promise<string> {
  try {
    switch (name) {
      // ClickUp
      case 'clickup_get_task': {
        const result = await getTask(input.task_id)
        return JSON.stringify(result, null, 2)
      }
      case 'clickup_create_task': {
        const data: any = { name: input.name }
        if (input.description) data.description = input.description
        if (input.status) data.status = input.status
        if (input.due_date) data.due_date = input.due_date
        const result = await createTask(input.list_id, data)
        return JSON.stringify(result, null, 2)
      }
      case 'clickup_update_task': {
        const { task_id, ...updates } = input
        const result = await updateTask(task_id, updates)
        return JSON.stringify(result, null, 2)
      }
      case 'clickup_search_tasks': {
        const teamId = process.env.CLICKUP_TEAM_ID || '9011152702'
        const result = await searchTasks(teamId, input.query)
        return JSON.stringify(result, null, 2)
      }
      case 'clickup_get_list_tasks': {
        const result = await getListTasks(input.list_id, { statuses: input.statuses })
        return JSON.stringify(result, null, 2)
      }
      case 'clickup_filter_tasks': {
        const teamId = process.env.CLICKUP_TEAM_ID || '9011152702'
        const result = await filterTasks(teamId, {
          due_date_gt: input.due_date_gt,
          due_date_lt: input.due_date_lt,
          statuses: input.statuses,
          list_ids: input.list_ids,
          include_closed: input.include_closed,
        })
        return JSON.stringify(result, null, 2)
      }

      // Google Calendar
      case 'calendar_list_events': {
        const result = await listEvents({
          timeMin: input.time_min,
          timeMax: input.time_max,
          maxResults: input.max_results,
          q: input.query,
        })
        return JSON.stringify(result, null, 2)
      }
      case 'calendar_create_event': {
        const result = await createEvent({
          summary: input.summary,
          description: input.description,
          start: { dateTime: input.start_datetime },
          end: { dateTime: input.end_datetime },
          attendees: input.attendees?.map((e: string) => ({ email: e })),
        })
        return JSON.stringify(result, null, 2)
      }
      case 'calendar_get_today': {
        const range = getTodayRange()
        const result = await listEvents({ timeMin: range.timeMin, timeMax: range.timeMax })
        return JSON.stringify(result, null, 2)
      }
      case 'calendar_get_tomorrow': {
        const range = getTomorrowRange()
        const result = await listEvents({ timeMin: range.timeMin, timeMax: range.timeMax })
        return JSON.stringify(result, null, 2)
      }
      case 'calendar_get_week': {
        const range = getWeekRange()
        const result = await listEvents({ timeMin: range.timeMin, timeMax: range.timeMax })
        return JSON.stringify(result, null, 2)
      }

      // Utility
      case 'get_client_info': {
        const id = input.identifier
        let found = findClientByPrefix(id) || findClientByName(id)
        if (found) {
          return JSON.stringify({ name: found[0], ...found[1] }, null, 2)
        }
        return JSON.stringify({ error: `Cliente "${id}" não encontrado. Clientes disponíveis: ${Object.keys(CLIENT_MAP).join(', ')}` })
      }

      default:
        return JSON.stringify({ error: `Tool "${name}" não reconhecida` })
    }
  } catch (error: any) {
    return JSON.stringify({ error: error.message || 'Erro ao executar tool' })
  }
}

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json()

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: 'Messages array required' }, { status: 400 })
    }

    const systemPrompt = buildSystemPrompt()

    // Loop de tool_use - continua até Claude responder com texto final
    let currentMessages = [...messages]
    let maxIterations = 10 // segurança contra loops infinitos
    let finalResponse = ''

    while (maxIterations > 0) {
      maxIterations--

      const response = await anthropic.messages.create({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4096,
        system: systemPrompt,
        tools: ASSISTANT_TOOLS,
        messages: currentMessages,
      })

      // Processa os content blocks
      const toolUseBlocks = response.content.filter(b => b.type === 'tool_use')
      const textBlocks = response.content.filter(b => b.type === 'text')

      // Se não há tool_use, retorna o texto final
      if (toolUseBlocks.length === 0) {
        finalResponse = textBlocks.map(b => b.text).join('\n')
        break
      }

      // Adiciona a resposta do assistant com as tool calls
      currentMessages.push({ role: 'assistant', content: response.content })

      // Executa todas as tools em paralelo
      const toolResults = await Promise.all(
        toolUseBlocks.map(async (block: any) => {
          const result = await executeTool(block.name, block.input)
          return {
            type: 'tool_result' as const,
            tool_use_id: block.id,
            content: result,
          }
        })
      )

      // Adiciona os resultados
      currentMessages.push({ role: 'user', content: toolResults })

      // Se stop_reason é end_turn E tem texto, finaliza
      if (response.stop_reason === 'end_turn' && textBlocks.length > 0) {
        finalResponse = textBlocks.map(b => b.text).join('\n')
        break
      }
    }

    return NextResponse.json({
      response: finalResponse,
      messages: currentMessages,
    })
  } catch (error: any) {
    console.error('Chat API error:', error)
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
