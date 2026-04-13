'use client'

import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [apiMessages, setApiMessages] = useState<any[]>([])
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Auto-resize textarea
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.style.height = 'auto'
      inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 150) + 'px'
    }
  }, [input])

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return

    const userMessage = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', content: userMessage }])
    setIsLoading(true)

    try {
      const newApiMessages = [...apiMessages, { role: 'user', content: userMessage }]

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newApiMessages }),
      })

      if (!res.ok) {
        throw new Error(`Erro ${res.status}`)
      }

      const data = await res.json()

      setMessages(prev => [...prev, { role: 'assistant', content: data.response }])
      setApiMessages(data.messages || newApiMessages)
    } catch (error: any) {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: `Erro ao processar: ${error.message}. Tente novamente.` },
      ])
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const quickActions = [
    { label: 'Briefing do dia', prompt: 'Me dê o briefing completo de hoje: agenda, tarefas pendentes e prioridades.' },
    { label: 'Tarefas pendentes', prompt: 'Quais são minhas tarefas pendentes organizadas por cliente?' },
    { label: 'Agenda da semana', prompt: 'Mostre minha agenda da semana com os compromissos.' },
    { label: 'Check-in', prompt: 'Faça o check-in do fim do dia: o que foi feito e o que ficou pendente.' },
  ]

  return (
    <div className="flex flex-col h-full">
      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#1e1e2e] flex items-center justify-center mb-6">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold mb-2">Olá, Pedro!</h2>
            <p className="text-[#a6adc8] mb-8 max-w-md">
              Sou sua assistente pessoal. Posso consultar sua agenda, gerenciar tarefas no ClickUp, e te ajudar a organizar o dia.
            </p>
            <div className="grid grid-cols-2 gap-3 max-w-lg w-full">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  onClick={() => {
                    setInput(action.prompt)
                    setTimeout(() => sendMessage(), 100)
                    setInput('')
                    setMessages(prev => [...prev, { role: 'user', content: action.prompt }])
                    setIsLoading(true)
                    fetch('/api/chat', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ messages: [...apiMessages, { role: 'user', content: action.prompt }] }),
                    })
                      .then(r => r.json())
                      .then(data => {
                        setMessages(prev => [...prev, { role: 'assistant', content: data.response }])
                        setApiMessages(data.messages)
                      })
                      .catch(err => {
                        setMessages(prev => [...prev, { role: 'assistant', content: `Erro: ${err.message}` }])
                      })
                      .finally(() => setIsLoading(false))
                  }}
                  className="p-3 rounded-xl bg-[#1e1e2e] border border-[#313244] hover:border-[#3b82f6] hover:bg-[#181825] transition-all text-sm text-left"
                >
                  <span className="text-[#3b82f6] font-medium">{action.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`message-enter flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-[#3b82f6] text-white'
                      : 'bg-[#1e1e2e] border border-[#313244]'
                  }`}
                >
                  {msg.role === 'assistant' ? (
                    <div className="chat-markdown">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="message-enter flex justify-start">
                <div className="bg-[#1e1e2e] border border-[#313244] rounded-2xl px-4 py-3">
                  <div className="flex gap-1.5 items-center">
                    <span className="typing-dot w-2 h-2 rounded-full bg-[#3b82f6]" />
                    <span className="typing-dot w-2 h-2 rounded-full bg-[#3b82f6]" />
                    <span className="typing-dot w-2 h-2 rounded-full bg-[#3b82f6]" />
                    <span className="text-[#6c7086] text-sm ml-2">Consultando dados...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="border-t border-[#313244] bg-[#11111b] px-4 py-3">
        <div className="max-w-3xl mx-auto flex gap-3 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Fale comigo... (Enter para enviar, Shift+Enter para nova linha)"
            rows={1}
            disabled={isLoading}
            className="flex-1 bg-[#1e1e2e] border border-[#313244] rounded-xl px-4 py-3 text-[#cdd6f4] placeholder-[#6c7086] resize-none focus:outline-none focus:border-[#3b82f6] transition-colors disabled:opacity-50"
          />
          <button
            onClick={sendMessage}
            disabled={!input.trim() || isLoading}
            className="bg-[#3b82f6] hover:bg-[#2563eb] disabled:opacity-40 disabled:hover:bg-[#3b82f6] text-white rounded-xl px-4 py-3 transition-colors flex-shrink-0"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
