import { z } from 'zod'
import OpenAI from 'openai'
import { config } from '../../config/index.js'
import type { AgentState } from '../state.js'
import type { IntentClassification } from '../../types/index.js'

const client = new OpenAI({ apiKey: config.openaiApiKey })

const intentSchema = z.object({
  intent: z.enum(['rag', 'web_search', 'direct']),
  reasoning: z.string(),
  query: z.string().min(1),
})

function safeParseJson(text: string): unknown {
  const trimmed = text.trim()
  try {
    return JSON.parse(trimmed)
  } catch {
    // Try to salvage JSON substring
    const start = trimmed.indexOf('{')
    const end = trimmed.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1))
      } catch {
        return null
      }
    }
    return null
  }
}

export async function intentClassifierNode(state: AgentState): Promise<Partial<AgentState>> {
  const query = state.userQuery

  const prompt = [
    `You are a router for a personal knowledge base AI assistant.`,
    `Given a user query, decide the best way to answer it.`,
    ``,
    `Return ONLY valid JSON with this schema:`,
    `{`,
    `  "intent": "rag" | "web_search" | "direct",`,
    `  "reasoning": "one sentence explanation",`,
    `  "query": "optimised search query (rephrase for retrieval if needed)"`,
    `}`,
    ``,
    `Rules:`,
    `- "rag": Use when the answer is likely in the user's personal notes, articles, or bookmarks.`,
    `- "web_search": Use when the question requires current/real-time information the knowledge base wouldn't have.`,
    `- "direct": Use when the answer is general knowledge you already know with high confidence.`,
    ``,
    `User query: ${query}`,
  ].join('\n')

  try {
    const res = await client.chat.completions.create({
      model: config.openaiModel,
      messages: [
        { role: 'system', content: 'You must output only JSON. Do not include markdown fences.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0,
    })

    const raw = res.choices[0]?.message?.content ?? ''
    const parsed = safeParseJson(raw)
    const result = intentSchema.safeParse(parsed)
    const intent: IntentClassification = result.success
      ? result.data
      : { intent: 'rag', reasoning: 'Fallback to RAG due to parse failure.', query }

    return { intent }
  } catch (err: any) {
    return {
      intent: { intent: 'rag', reasoning: 'Fallback to RAG due to classifier error.', query },
      error: `intentClassifier: ${err?.message ?? String(err)}`,
    }
  }
}

