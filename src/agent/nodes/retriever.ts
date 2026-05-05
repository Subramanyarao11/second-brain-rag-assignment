import type { AgentState } from '../state.js'
import { embedTexts } from '../../ingestion/embedder.js'
import { queryChunks } from '../../ingestion/vectorStore.js'

export async function retrieverNode(state: AgentState): Promise<Partial<AgentState>> {
  const query = state.intent?.query ?? state.userQuery
  try {
    const [embedding] = await embedTexts([query])
    const retrieved = await queryChunks(embedding)
    const filtered = retrieved.filter((c) => c.score >= 0.4)

    if (filtered.length === 0) {
      return {
        retrievedChunks: [],
        intent: state.intent ? { ...state.intent, intent: 'web_search' } : { intent: 'web_search', reasoning: 'No KB hits', query },
      }
    }

    return { retrievedChunks: filtered, decisionPath: 'rag' }
  } catch (err: any) {
    return { retrievedChunks: [], error: `retriever: ${err?.message ?? String(err)}` }
  }
}

