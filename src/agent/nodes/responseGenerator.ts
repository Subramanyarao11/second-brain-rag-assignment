import OpenAI from 'openai'
import { config } from '../../config/index.js'
import type { AgentState } from '../state.js'
import type { RetrievedChunk } from '../../types/index.js'

const client = new OpenAI({ apiKey: config.openaiApiKey })

function avg(nums: number[]) {
  if (nums.length === 0) return 0
  return nums.reduce((a, b) => a + b, 0) / nums.length
}

function confidenceFromScores(scores: number[]): 'high' | 'medium' | 'low' {
  const a = avg(scores)
  if (a > 0.75) return 'high'
  if (a > 0.55) return 'medium'
  return 'low'
}

function formatHistory(history: AgentState['conversationHistory']) {
  const last = history.slice(-4)
  return last.map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n')
}

function formatChunks(chunks: RetrievedChunk[]) {
  return chunks
    .map((c) => {
      const title = c.metadata.title ?? c.metadata.sourceUrl ?? 'Untitled'
      const sourceType = c.metadata.sourceType
      return `--- Source: ${title} (${sourceType}) ---\n${c.content}\n`
    })
    .join('\n')
}

export async function responseGeneratorNode(state: AgentState): Promise<Partial<AgentState>> {
  const hasRag = state.retrievedChunks.length > 0
  const hasWeb = state.webSearchResults.length > 0

  const history = formatHistory(state.conversationHistory)
  const question = state.userQuery

  let system = 'You are a helpful assistant.'
  let user = question
  let decisionPath: 'rag' | 'web_search' | 'direct' = 'direct'
  let sources: RetrievedChunk[] = []

  if (hasRag) {
    system =
      'You are a personal knowledge assistant. Answer the question using ONLY the provided context from the user’s personal notes and saved articles. If the context does not contain enough information, say so clearly.'
    user = [
      'Context:',
      formatChunks(state.retrievedChunks),
      '',
      'Conversation history:',
      history || '(none)',
      '',
      `Question: ${question}`,
      '',
      'Write in clean Markdown (headings, bullets, links).',
      'At the end, add a single line: "Sources: ..." listing titles/URLs you used.',
    ].join('\n')
    decisionPath = 'rag'
    sources = state.retrievedChunks
  } else if (hasWeb) {
    system =
      'You are a helpful assistant. Answer the question using the provided web search snippets. If they are insufficient, say so.'
    user = [
      'Web search results:',
      state.webSearchResults.join('\n\n'),
      '',
      'Conversation history:',
      history || '(none)',
      '',
      `Question: ${question}`,
      '',
      'Write in clean Markdown (headings, bullets, links).',
      'At the end, add a single line: "Sources: ..." listing URLs you used.',
    ].join('\n')
    decisionPath = 'web_search'
    sources = []
  } else {
    system = 'You are a helpful assistant. Answer directly and concisely.'
    user = [
      'Conversation history:',
      history || '(none)',
      '',
      `Question: ${question}`,
    ].join('\n')
    decisionPath = state.intent?.intent === 'rag' ? 'rag' : state.intent?.intent === 'web_search' ? 'web_search' : 'direct'
  }

  try {
    const res = await client.chat.completions.create({
      model: config.openaiModel,
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      temperature: 0.2,
    })

    const finalAnswer = res.choices[0]?.message?.content?.trim() ?? ''
    const confidence = hasRag ? confidenceFromScores(state.retrievedChunks.map((c) => c.score)) : 'medium'

    return {
      finalAnswer,
      sources: hasRag ? sources : [],
      decisionPath,
      confidence,
    }
  } catch (err: any) {
    return {
      finalAnswer: 'Sorry — I hit an error while generating a response.',
      sources: [],
      decisionPath,
      confidence: 'low',
      error: `responseGenerator: ${err?.message ?? String(err)}`,
    }
  }
}

