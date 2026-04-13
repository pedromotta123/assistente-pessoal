# Assistente PM - Exact BI

Aplicativo web de assistente pessoal para gestão de clientes, tarefas e agenda.

## Setup

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
```bash
cp .env.example .env.local
```

Edite `.env.local` com suas credenciais:
- **ANTHROPIC_API_KEY**: Chave da API Claude (Anthropic)
- **CLICKUP_API_TOKEN**: Token pessoal do ClickUp
- **GOOGLE_CLIENT_ID / SECRET / REFRESH_TOKEN**: Credenciais OAuth2 do Google Calendar

### 3. Rodar em desenvolvimento
```bash
npm run dev
```

Acesse: http://localhost:3000

## Funcionalidades

- **Chat com IA**: Converse com sua assistente que tem acesso ao ClickUp e Google Calendar
- **Briefing automático**: Painel lateral com agenda do dia, amanhã e tarefas pendentes
- **Ações rápidas**: Briefing, tarefas pendentes, agenda da semana, check-in
- **Tool use**: A assistente executa ações reais no ClickUp (criar/atualizar tasks) e Calendar (consultar/criar eventos)

## Arquitetura

```
src/
├── lib/
│   ├── clickup.ts          # Cliente API ClickUp com mapa de clientes
│   ├── calendar.ts         # Cliente API Google Calendar
│   └── assistant-context.ts # System prompt + definição de tools
├── app/
│   ├── api/
│   │   ├── chat/route.ts    # Endpoint chat com Claude + tool_use loop
│   │   └── briefing/route.ts # Endpoint dados do briefing
│   ├── components/
│   │   ├── Chat.tsx         # Interface de chat
│   │   ├── Briefing.tsx     # Painel de briefing
│   │   └── Dashboard.tsx    # Layout principal
│   ├── page.tsx
│   ├── layout.tsx
│   └── globals.css
```
