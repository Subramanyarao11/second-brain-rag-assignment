'use client'

export type SourceType = 'apple_notes' | 'medium' | 'youtube' | 'pdf' | 'other'

export type RetrievedChunk = {
  id: string
  content: string
  score: number
  metadata: {
    sourceType: SourceType
    sourceUrl?: string
    title?: string
  }
}

function badgeClasses(t: SourceType) {
  switch (t) {
    case 'apple_notes':
      return 'bg-teal-500/15 text-teal-200 ring-1 ring-teal-500/30'
    case 'medium':
      return 'bg-sky-500/15 text-sky-200 ring-1 ring-sky-500/30'
    case 'youtube':
      return 'bg-rose-500/15 text-rose-200 ring-1 ring-rose-500/30'
    case 'pdf':
      return 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-500/30'
    default:
      return 'bg-zinc-500/15 text-zinc-200 ring-1 ring-zinc-500/30'
  }
}

export function SourcePanel({ sources }: { sources: RetrievedChunk[] }) {
  if (!sources || sources.length === 0) return null

  return (
    <details className="rounded-xl bg-zinc-950/40 px-4 py-3 ring-1 ring-zinc-800">
      <summary className="cursor-pointer select-none text-sm text-zinc-200">
        Sources <span className="text-zinc-400">({sources.length})</span>
      </summary>
      <div className="mt-3 space-y-3">
        {sources.map((s) => {
          const title = s.metadata.title ?? s.metadata.sourceUrl ?? 'Untitled'
          const snippet = (s.content ?? '').slice(0, 150).replace(/\s+/g, ' ').trim()
          const scorePct = Math.round((s.score ?? 0) * 100)

          return (
            <div key={s.id} className="rounded-lg bg-zinc-900/50 p-3 ring-1 ring-zinc-800">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full px-2 py-0.5 text-xs ${badgeClasses(s.metadata.sourceType)}`}>
                  {s.metadata.sourceType}
                </span>
                {s.metadata.sourceUrl ? (
                  <a
                    className="text-sm text-zinc-100 underline decoration-zinc-600 underline-offset-2 hover:decoration-zinc-200"
                    href={s.metadata.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {title}
                  </a>
                ) : (
                  <span className="text-sm text-zinc-100">{title}</span>
                )}
                <span className="text-xs text-zinc-400">· {scorePct}%</span>
              </div>
              {snippet ? <div className="mt-2 text-xs text-zinc-300">{snippet}…</div> : null}
            </div>
          )
        })}
      </div>
    </details>
  )
}

