'use client'

import { useMemo, useState } from 'react'
import { MessageBubble } from './MessageBubble'
import { SourcePanel, type RetrievedChunk } from './SourcePanel'

type AgentMeta = {
  sources?: RetrievedChunk[]
  decisionPath?: string
  confidence?: string
  error?: string | null
}

type UiMessage = {
  id: string
  role: 'user' | 'assistant'
  content: string
  meta?: AgentMeta
}

export function ChatWindow() {
  const [messages, setMessages] = useState<UiMessage[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [topError, setTopError] = useState<string | null>(null)

  const historyForApi = useMemo(
    () => messages.map((m) => ({ role: m.role, content: m.content })),
    [messages],
  )

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const query = input.trim()
    if (!query || isLoading) return

    setTopError(null)
    const userMsg: UiMessage = { id: crypto.randomUUID(), role: 'user', content: query }
    const pendingId = crypto.randomUUID()
    const pendingMsg: UiMessage = { id: pendingId, role: 'assistant', content: 'Thinking…' }
    setMessages((prev) => [...prev, userMsg, pendingMsg])
    setInput('')
    setIsLoading(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, history: historyForApi }),
      })
      const data = (await res.json().catch(() => null)) as
        | {
            answer: string
            sources: RetrievedChunk[]
            decisionPath?: string
            confidence?: string
            error?: string | null
          }
        | null

      if (!res.ok) {
        const errMsg = data?.error || `HTTP ${res.status} from /api/chat`
        setTopError(errMsg)
        setMessages((prev) =>
          prev.map((m) =>
            m.id === pendingId ? { ...m, content: 'Sorry — the API returned an error.', meta: { error: errMsg } } : m,
          ),
        )
        return
      }

      if (!data) {
        const errMsg = 'Invalid JSON from /api/chat'
        setTopError(errMsg)
        setMessages((prev) =>
          prev.map((m) =>
            m.id === pendingId ? { ...m, content: 'Sorry — the API returned invalid JSON.', meta: { error: errMsg } } : m,
          ),
        )
        return
      }

      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingId
            ? {
                id: pendingId,
                role: 'assistant',
                content: data.answer ?? '',
                meta: {
                  sources: data.sources ?? [],
                  decisionPath: data.decisionPath,
                  confidence: data.confidence,
                  error: data.error ?? null,
                },
              }
            : m,
        ),
      )
    } catch (err: any) {
      const errMsg = err?.message ?? String(err)
      setTopError(errMsg)
      setMessages((prev) =>
        prev.map((m) =>
          m.id === pendingId ? { ...m, content: 'Sorry — something went wrong calling the API.', meta: { error: errMsg } } : m,
        ),
      )
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <div className="text-lg font-semibold">Personal Second Brain</div>
          <div className="text-sm text-zinc-400">Ask a question. The assistant will cite sources when available.</div>
        </div>
        <a
          className="text-sm text-zinc-300 underline decoration-zinc-700 underline-offset-4 hover:decoration-zinc-200"
          href="http://localhost:3001/sources"
          target="_blank"
          rel="noreferrer"
        >
          View indexed sources
        </a>
      </div>

      {topError ? (
        <div className="mb-3 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-200 ring-1 ring-rose-500/30">
          {topError}
        </div>
      ) : null}

      <div className="flex-1 space-y-3 overflow-auto rounded-2xl bg-zinc-950/40 p-4 ring-1 ring-zinc-800">
        {messages.length === 0 ? (
          <div className="text-sm text-zinc-400">
            Try:
            <div className="mt-2 space-y-1 text-zinc-300">
              <div>- What patterns have I noted for handling async errors in TypeScript?</div>
              <div>- What is the difference between null and undefined in JavaScript?</div>
              <div>- What is the latest version of Next.js?</div>
            </div>
          </div>
        ) : null}

        {messages.map((m) => {
          const meta = (m.meta ?? {}) as AgentMeta
          return (
            <div key={m.id} className="space-y-2">
              <MessageBubble role={m.role} markdown={m.role === 'assistant'}>
                {m.content}
              </MessageBubble>
              {m.role === 'assistant' ? (
                <div className="space-y-2">
                  {meta.decisionPath || meta.confidence ? (
                    <div className="text-xs text-zinc-400">
                      {meta.decisionPath ? <span className="mr-2">Path: {meta.decisionPath}</span> : null}
                      {meta.confidence ? <span>Confidence: {meta.confidence}</span> : null}
                      {meta.error ? <span className="ml-2 text-rose-300">({meta.error})</span> : null}
                    </div>
                  ) : null}
                  <SourcePanel sources={meta.sources ?? []} />
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      <form onSubmit={onSubmit} className="mt-4 flex gap-3">
        <input
          className="flex-1 rounded-xl bg-zinc-900 px-4 py-3 text-sm text-zinc-100 ring-1 ring-zinc-800 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask anything…"
        />
        <button
          type="submit"
          disabled={isLoading}
          className="rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? 'Thinking…' : 'Send'}
        </button>
      </form>
    </div>
  )
}

