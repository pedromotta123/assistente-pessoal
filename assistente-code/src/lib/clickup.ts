const CLICKUP_API = 'https://api.clickup.com/api/v2'
const TOKEN = process.env.CLICKUP_API_TOKEN!

async function clickupFetch(path: string, options: RequestInit = {}) {
  const res = await fetch(`${CLICKUP_API}${path}`, {
    ...options,
    headers: {
      'Authorization': TOKEN,
      'Content-Type': 'application/json',
      ...options.headers
    }
  })
  if (!res.ok) throw new Error(`ClickUp API error: ${res.status} ${await res.text()}`)
  return res.json()
}

// ========== TASKS ==========

export async function getTask(taskId: string) {
  return clickupFetch(`/task/${taskId}`)
}

export async function createTask(listId: string, data: {
  name: string
  description?: string
  status?: string
  assignees?: number[]
  due_date?: number
  start_date?: number
}) {
  return clickupFetch(`/list/${listId}/task`, {
    method: 'POST',
    body: JSON.stringify(data)
  })
}

export async function updateTask(taskId: string, data: Record<string, any>) {
  return clickupFetch(`/task/${taskId}`, {
    method: 'PUT',
    body: JSON.stringify(data)
  })
}

export async function filterTasks(teamId: string, filters: {
  due_date_gt?: number
  due_date_lt?: number
  statuses?: string[]
  assignees?: number[]
  list_ids?: string[]
  include_closed?: boolean
}) {
  const params = new URLSearchParams()
  if (filters.due_date_gt) params.append('due_date_gt', String(filters.due_date_gt))
  if (filters.due_date_lt) params.append('due_date_lt', String(filters.due_date_lt))
  if (filters.statuses) filters.statuses.forEach(s => params.append('statuses[]', s))
  if (filters.assignees) filters.assignees.forEach(a => params.append('assignees[]', String(a)))
  if (filters.list_ids) filters.list_ids.forEach(l => params.append('list_ids[]', l))
  if (filters.include_closed) params.append('include_closed', 'true')

  return clickupFetch(`/team/${teamId}/task?${params}`)
}

export async function searchTasks(teamId: string, query: string) {
  return clickupFetch(`/team/${teamId}/task?name=${encodeURIComponent(query)}`)
}

// ========== WORKSPACE ==========

export async function getWorkspaceHierarchy(teamId: string) {
  return clickupFetch(`/team/${teamId}/space?archived=false`)
}

export async function getListTasks(listId: string, options?: { statuses?: string[] }) {
  const params = new URLSearchParams()
  if (options?.statuses) options.statuses.forEach(s => params.append('statuses[]', s))
  return clickupFetch(`/list/${listId}/task?${params}`)
}

// ========== MAPA DE CLIENTES ==========

export const CLIENT_MAP: Record<string, { prefix: string; listId: string; space: string }> = {
  'Prainha':       { prefix: 'PRN',  listId: '901317115765', space: 'Gestão Estratégica' },
  'Alumifont':     { prefix: 'ALM',  listId: '901316536695', space: 'Gestão Financeira' },
  'Translesto':    { prefix: 'TRL',  listId: '901313415681', space: 'Gestão Estratégica' },
  'Equiptech':     { prefix: 'EQP',  listId: '901313523064', space: 'Gestão Estratégica' },
  'Recife Portas': { prefix: 'REC',  listId: '901313415678', space: 'Gestão Estratégica' },
  'Rivus':         { prefix: 'RVS',  listId: '901326087081', space: 'Gestão Estratégica' },
  'TATODesk':      { prefix: 'TATO', listId: '901326390350', space: 'Gestão Estratégica' },
  'Spazio':        { prefix: 'SPZ',  listId: '901309921243', space: 'Spazio' },
  'Ray Consulting':{ prefix: 'RAY',  listId: '901313415206', space: 'Gestão Estratégica' },
  'Sellecta':      { prefix: 'SEL',  listId: '901313415691', space: 'Gestão Estratégica' },
}

export function findClientByPrefix(prefix: string) {
  return Object.entries(CLIENT_MAP).find(([_, v]) => v.prefix === prefix.toUpperCase())
}

export function findClientByName(name: string) {
  const lower = name.toLowerCase()
  return Object.entries(CLIENT_MAP).find(([k]) => k.toLowerCase().includes(lower))
}
