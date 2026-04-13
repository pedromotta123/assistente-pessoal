'use client'

import { useState, useEffect } from 'react'

interface BriefingData {
  today: {
    date: string
    events: { summary: string; start: string; end: string; location?: string; hangoutLink?: string }[]
  }
  tomorrow: {
    events: { summary: string; start: string; end: string }[]
  }
  tasks: {
    total: number
    byClient: Record<string, { id: string; name: string; status: string; due_date?: string; url?: string }[]>
  }
  clients: string[]
}

function formatTime(dateStr: string) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Recife' })
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    'a executar': 'bg-yellow-500/20 text-yellow-400',
    'em execução': 'bg-blue-500/20 text-blue-400',
    'em aprovação': 'bg-purple-500/20 text-purple-400',
    'concluída': 'bg-green-500/20 text-green-400',
    'bloqueada': 'bg-red-500/20 text-red-400',
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full ${colors[status] || 'bg-gray-500/20 text-gray-400'}`}>
      {status}
    </span>
  )
}

export default function Briefing() {
  const [data, setData] = useState<BriefingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/briefing')
      .then(r => r.json())
      .then(d => {
        if (d.error) throw new Error(d.error)
        setData(d)
      })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-[#1e1e2e] rounded-xl p-4 pulse-loading">
            <div className="h-4 bg-[#313244] rounded w-1/3 mb-3" />
            <div className="h-3 bg-[#313244] rounded w-2/3 mb-2" />
            <div className="h-3 bg-[#313244] rounded w-1/2" />
          </div>
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 text-red-400">
          <p className="font-medium">Erro ao carregar briefing</p>
          <p className="text-sm mt-1">{error}</p>
          <p className="text-sm mt-2 text-[#6c7086]">Verifique se as variáveis de ambiente estão configuradas no .env.local</p>
        </div>
      </div>
    )
  }

  if (!data) return null

  return (
    <div className="p-6 space-y-6 overflow-y-auto">
      {/* Header */}
      <div>
        <h2 className="text-lg font-semibold mb-1">Briefing</h2>
        <p className="text-[#a6adc8] text-sm capitalize">{data.today.date}</p>
      </div>

      {/* Agenda de Hoje */}
      <div className="bg-[#1e1e2e] rounded-xl border border-[#313244] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#313244] flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
          </svg>
          <h3 className="font-medium text-sm">Agenda de Hoje</h3>
          <span className="text-xs text-[#6c7086] ml-auto">{data.today.events.length} eventos</span>
        </div>
        <div className="divide-y divide-[#313244]">
          {data.today.events.length === 0 ? (
            <p className="px-4 py-3 text-sm text-[#6c7086]">Nenhum evento hoje</p>
          ) : (
            data.today.events.map((event, i) => (
              <div key={i} className="px-4 py-3 flex items-start gap-3">
                <div className="text-[#3b82f6] font-mono text-sm min-w-[45px]">
                  {formatTime(event.start)}
                </div>
                <div>
                  <p className="text-sm font-medium">{event.summary}</p>
                  {event.location && (
                    <p className="text-xs text-[#6c7086] mt-0.5">{event.location}</p>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Agenda de Amanhã */}
      {data.tomorrow.events.length > 0 && (
        <div className="bg-[#1e1e2e] rounded-xl border border-[#313244] overflow-hidden">
          <div className="px-4 py-3 border-b border-[#313244] flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a6adc8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
            <h3 className="font-medium text-sm">Amanhã</h3>
            <span className="text-xs text-[#6c7086] ml-auto">{data.tomorrow.events.length} eventos</span>
          </div>
          <div className="divide-y divide-[#313244]">
            {data.tomorrow.events.map((event, i) => (
              <div key={i} className="px-4 py-3 flex items-start gap-3">
                <div className="text-[#a6adc8] font-mono text-sm min-w-[45px]">
                  {formatTime(event.start)}
                </div>
                <p className="text-sm">{event.summary}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tarefas Pendentes */}
      <div className="bg-[#1e1e2e] rounded-xl border border-[#313244] overflow-hidden">
        <div className="px-4 py-3 border-b border-[#313244] flex items-center gap-2">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#a6e3a1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <h3 className="font-medium text-sm">Tarefas Pendentes</h3>
          <span className="text-xs text-[#6c7086] ml-auto">{data.tasks.total} tarefas</span>
        </div>
        <div className="divide-y divide-[#313244]">
          {Object.keys(data.tasks.byClient).length === 0 ? (
            <p className="px-4 py-3 text-sm text-[#6c7086]">Nenhuma tarefa pendente</p>
          ) : (
            Object.entries(data.tasks.byClient).map(([client, tasks]) => (
              <div key={client} className="px-4 py-3">
                <p className="text-xs font-medium text-[#3b82f6] mb-2">{client}</p>
                <div className="space-y-1.5">
                  {tasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-2">
                      <p className="text-sm flex-1 truncate">{task.name}</p>
                      <StatusBadge status={task.status} />
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
