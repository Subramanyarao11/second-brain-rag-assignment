'use client'

import type { ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export function MessageBubble({
  role,
  children,
  markdown,
}: {
  role: 'user' | 'assistant'
  children: ReactNode
  markdown?: boolean
}) {
  const isUser = role === 'user'
  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={[
          'max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed',
          isUser ? 'bg-indigo-600 text-white' : 'bg-zinc-900 text-zinc-100 ring-1 ring-zinc-800',
        ].join(' ')}
      >
        {markdown ? (
          <div className="prose prose-invert max-w-none prose-a:text-indigo-300 prose-a:underline-offset-4 prose-pre:bg-zinc-950 prose-pre:ring-1 prose-pre:ring-zinc-800 prose-code:text-zinc-100">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{String(children ?? '')}</ReactMarkdown>
          </div>
        ) : (
          <div className="whitespace-pre-wrap">{children}</div>
        )}
      </div>
    </div>
  )
}

