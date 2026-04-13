import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Assistente PM | Exact BI',
  description: 'Assistente pessoal de gestão - Pedro Motta',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <body className="bg-[#0a0a14] text-[#cdd6f4] min-h-screen">
        {children}
      </body>
    </html>
  )
}
