import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { zValidator } from '@hono/zod-validator'
import { z } from 'zod'
import { serve } from '@hono/node-server'

import { agent } from '../agent/graph.js'
import { initialState } from '../agent/state.js'
import { config } from '../config/index.js'
import { getSourceSummary } from '../ingestion/vectorStore.js'
import { runIngestionPipeline } from '../ingestion/pipeline.js'

const app = new Hono()
app.use('*', cors())

app.get('/', (c) => {
  return c.json({
    ok: true,
    service: 'second-brain-api',
    endpoints: {
      chat: { method: 'POST', path: '/chat' },
      sources: { method: 'GET', path: '/sources' },
      ingest: { method: 'POST', path: '/ingest' },
    },
  })
})

const chatSchema = z.object({
  query: z.string().min(1),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string(),
      }),
    )
    .default([]),
})

app.post('/chat', zValidator('json', chatSchema), async (c) => {
  const { query, history } = c.req.valid('json')
  const result = await agent.invoke({
    ...initialState,
    userQuery: query,
    conversationHistory: history,
  })

  return c.json({
    answer: result.finalAnswer,
    sources: result.sources,
    decisionPath: result.decisionPath,
    confidence: result.confidence,
    error: result.error,
  })
})

app.get('/sources', async (c) => {
  const summary = await getSourceSummary()
  return c.json(summary)
})

app.post('/ingest', async (c) => {
  runIngestionPipeline().catch((err) => console.error('ingest error:', err))
  return c.json({ status: 'started' })
})

serve({ fetch: app.fetch, port: config.apiPort })
console.log(`API running on http://localhost:${config.apiPort}`)

