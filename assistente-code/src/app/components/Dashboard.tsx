'use client'

import { useState } from 'react'
import Chat from './Chat'
import Briefing from './Briefing'

type Tab = 'chat' | 'briefing'

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<Tab>('chat')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <div className="h-screen flex flex-col">
      {/* Top Bar */}
      <header className="bg-[#11111b] border-b border-[#313244] px-4 py-2.5 flex items-center gap-4 flex-shrink-0">
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="text-[#a6adc8] hover:text-white transition-colors lg:hidden"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>

        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#3b82f6] flex items-center justify-center">
            <span className="text-white font-bold text-sm">PM</span>
          </div>
          <div>
            <h1 className="text-sm font-semibold leading-tight">Assistente PM</h1>
            <p className="text-xs text-[#6c7086]">Exact BI</p>
          </div>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            onClick={() => setActiveTab('chat')}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              activeTab === 'chat'
                ? 'bg-[#3b82f6] text-white'
                : 'text-[#a6adc8] hover:bg-[#1e1e2e]'
            }`}
          >
            Chat
          </button>
          <button
            onClick={() => setActiveTab('briefing')}
            className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
              activeTab === 'briefing'
                ? 'bg-[#3b82f6] text-white'
                : 'text-[#a6adc8] hover:bg-[#1e1e2e]'
            }`}
          >
            Briefing
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex overflow-hidden">
        {/* Sidebar - Briefing (desktop) */}
        {sidebarOpen && activeTab === 'chat' && (
          <aside className="hidden lg:block w-[380px] border-r border-[#313244] bg-[#11111b] overflow-y-auto flex-shrink-0">
            <Briefing />
          </aside>
        )}

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {activeTab === 'chat' ? <Chat /> : <Briefing />}
        </div>
      </main>
    </div>
  )
}
