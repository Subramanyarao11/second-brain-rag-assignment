import { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  const body = await req.json()

  // Support both:
  // - { query, history } (our UI)
  // - { messages } (Vercel AI SDK default)
  const payload =
    body?.query
      ? body
      : {
          query: String(body?.messages?.at?.(-1)?.content ?? ''),
          history: Array.isArray(body?.messages)
            ? body.messages
                .slice(0, -1)
                .map((m: any) => ({ role: m.role, content: m.content }))
            : [],
        }

  const res = await fetch('http://localhost:3001/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })

  return new Response(res.body, {
    status: res.status,
    headers: { 'Content-Type': 'application/json' },
  })
}

