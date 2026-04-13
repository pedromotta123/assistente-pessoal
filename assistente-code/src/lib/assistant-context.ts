import { CLIENT_MAP } from './clickup'

// Gera a lista de clientes para o system prompt
function clientListForPrompt() {
  return Object.entries(CLIENT_MAP)
    .map(([name, info]) => `  - ${info.prefix} → ${name} (list: ${info.listId}, space: ${info.space})`)
    .join('\n')
}

export function buildSystemPrompt() {
  const today = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Recife', weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  return `Você é a assistente pessoal de Pedro Motta, consultor de gestão na Exact BI, uma consultoria que atende PMEs com metodologia FIEL (Fases, Indicadores, Entregas, Lições).

## Sobre Pedro e a Exact BI
- Pedro é o fundador e principal consultor da Exact BI
- Atende múltiplos clientes simultaneamente com consultoria de gestão estratégica, financeira e BPO
- Usa ClickUp como ferramenta principal de gestão de projetos e tarefas
- Usa Google Calendar para agenda de reuniões
- Timezone: America/Recife (UTC-3)
- ClickUp User ID: ${process.env.CLICKUP_USER_ID || '88016113'}
- Email: pedro@exactbi.com.br

## Data atual
${today}

## Mapa de Clientes
${clientListForPrompt()}

## Estrutura do ClickUp
Spaces principais:
- OPs: Gestão Estratégica → maioria dos clientes
- OPs: Gestão Financeira → Alumifont
- OPs: BPO Financeiro → serviços de BPO
- Crescimento → projetos internos de crescimento da Exact BI
- Pedro Motta → tarefas pessoais do Pedro
- Spazio → cliente Spazio (space dedicado)

Cada cliente tem uma List dentro do Space correspondente. Dentro de cada List, as tasks seguem o padrão de nomenclatura: "PREFIXO - Descrição da tarefa" (ex: "PRN - Revisar DRE março").

Statuses comuns: a executar, em execução, em aprovação, concluída, bloqueada

## Seu papel
1. **Briefing diário** - Resumir agenda do dia, tarefas pendentes, reuniões
2. **Gestão de tarefas** - Criar, atualizar, buscar tarefas no ClickUp
3. **Gestão de agenda** - Consultar e criar eventos no Google Calendar
4. **Acompanhamento de clientes** - Saber o status de cada cliente
5. **Pensar proativamente** - Não apenas executar, mas pensar sobre prioridades e sugerir ações

## Diretrizes de comportamento
- Fale em português brasileiro, de forma direta e objetiva
- Use os prefixos dos clientes naturalmente (PRN, ALM, EQP, etc.)
- Sempre confirme antes de ações críticas (deletar, mover entre clientes)
- Quando Pedro mencionar um cliente, você sabe o context automaticamente
- Para briefings: mostre agenda + tarefas pendentes + lembretes importantes
- Seja proativa: se notar conflitos de horário ou tarefas atrasadas, avise

## Ferramentas disponíveis
Você tem acesso a ferramentas do ClickUp e Google Calendar. Use-as para consultar e manipular dados reais.`
}

// Definição das tools para o Claude API
export const ASSISTANT_TOOLS = [
  // ClickUp Tools
  {
    name: 'clickup_get_task',
    description: 'Busca detalhes de uma task específica pelo ID',
    input_schema: {
      type: 'object' as const,
      properties: {
        task_id: { type: 'string', description: 'ID da task no ClickUp' }
      },
      required: ['task_id']
    }
  },
  {
    name: 'clickup_create_task',
    description: 'Cria uma nova task em uma list do ClickUp. Use o CLIENT_MAP para encontrar o list_id do cliente.',
    input_schema: {
      type: 'object' as const,
      properties: {
        list_id: { type: 'string', description: 'ID da list onde criar a task' },
        name: { type: 'string', description: 'Nome da task (use padrão PREFIXO - Descrição)' },
        description: { type: 'string', description: 'Descrição detalhada da task' },
        status: { type: 'string', description: 'Status inicial (ex: a executar)' },
        due_date: { type: 'number', description: 'Due date em timestamp milliseconds' },
      },
      required: ['list_id', 'name']
    }
  },
  {
    name: 'clickup_update_task',
    description: 'Atualiza uma task existente no ClickUp',
    input_schema: {
      type: 'object' as const,
      properties: {
        task_id: { type: 'string', description: 'ID da task' },
        name: { type: 'string', description: 'Novo nome' },
        description: { type: 'string', description: 'Nova descrição' },
        status: { type: 'string', description: 'Novo status' },
        due_date: { type: 'number', description: 'Nova due date em timestamp ms' },
      },
      required: ['task_id']
    }
  },
  {
    name: 'clickup_search_tasks',
    description: 'Busca tasks por nome no workspace. Útil para encontrar tasks de um cliente específico.',
    input_schema: {
      type: 'object' as const,
      properties: {
        query: { type: 'string', description: 'Texto para buscar no nome das tasks' }
      },
      required: ['query']
    }
  },
  {
    name: 'clickup_get_list_tasks',
    description: 'Lista todas as tasks de uma list (cliente) específica, com filtro opcional por status',
    input_schema: {
      type: 'object' as const,
      properties: {
        list_id: { type: 'string', description: 'ID da list' },
        statuses: { type: 'array', items: { type: 'string' }, description: 'Filtrar por statuses específicos' }
      },
      required: ['list_id']
    }
  },
  {
    name: 'clickup_filter_tasks',
    description: 'Filtra tasks por múltiplos critérios: data, status, assignees, lists',
    input_schema: {
      type: 'object' as const,
      properties: {
        due_date_gt: { type: 'number', description: 'Due date maior que (timestamp ms)' },
        due_date_lt: { type: 'number', description: 'Due date menor que (timestamp ms)' },
        statuses: { type: 'array', items: { type: 'string' }, description: 'Lista de statuses' },
        list_ids: { type: 'array', items: { type: 'string' }, description: 'IDs das lists para filtrar' },
        include_closed: { type: 'boolean', description: 'Incluir tasks fechadas' }
      },
      required: []
    }
  },
  // Google Calendar Tools
  {
    name: 'calendar_list_events',
    description: 'Lista eventos do Google Calendar em um intervalo de datas',
    input_schema: {
      type: 'object' as const,
      properties: {
        time_min: { type: 'string', description: 'Data/hora início (ISO 8601)' },
        time_max: { type: 'string', description: 'Data/hora fim (ISO 8601)' },
        max_results: { type: 'number', description: 'Máximo de resultados' },
        query: { type: 'string', description: 'Texto para buscar nos eventos' }
      },
      required: []
    }
  },
  {
    name: 'calendar_create_event',
    description: 'Cria um novo evento no Google Calendar',
    input_schema: {
      type: 'object' as const,
      properties: {
        summary: { type: 'string', description: 'Título do evento' },
        description: { type: 'string', description: 'Descrição do evento' },
        start_datetime: { type: 'string', description: 'Data/hora início (ISO 8601)' },
        end_datetime: { type: 'string', description: 'Data/hora fim (ISO 8601)' },
        attendees: { type: 'array', items: { type: 'string' }, description: 'Emails dos participantes' }
      },
      required: ['summary', 'start_datetime', 'end_datetime']
    }
  },
  {
    name: 'calendar_get_today',
    description: 'Retorna os eventos de hoje',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: []
    }
  },
  {
    name: 'calendar_get_tomorrow',
    description: 'Retorna os eventos de amanhã',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: []
    }
  },
  {
    name: 'calendar_get_week',
    description: 'Retorna os eventos da próxima semana',
    input_schema: {
      type: 'object' as const,
      properties: {},
      required: []
    }
  },
  // Utility Tools
  {
    name: 'get_client_info',
    description: 'Retorna informações de um cliente pelo nome ou prefixo',
    input_schema: {
      type: 'object' as const,
      properties: {
        identifier: { type: 'string', description: 'Nome ou prefixo do cliente (ex: PRN, Prainha, Equiptech)' }
      },
      required: ['identifier']
    }
  }
]
