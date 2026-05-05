import { Annotation } from '@langchain/langgraph'
import type { ChatMessage, RetrievedChunk, IntentClassification } from '../types/index.js'

export const AgentAnnotation = Annotation.Root({
  userQuery: Annotation<string>({ reducer: (_l, r) => r, default: () => '' }),
  conversationHistory: Annotation<ChatMessage[]>({ reducer: (_l, r) => r, default: () => [] }),

  intent: Annotation<IntentClassification | null>({ reducer: (_l, r) => r, default: () => null }),

  retrievedChunks: Annotation<RetrievedChunk[]>({ reducer: (_l, r) => r, default: () => [] }),
  webSearchResults: Annotation<string[]>({ reducer: (_l, r) => r, default: () => [] }),

  finalAnswer: Annotation<string>({ reducer: (_l, r) => r, default: () => '' }),
  sources: Annotation<RetrievedChunk[]>({ reducer: (_l, r) => r, default: () => [] }),
  decisionPath: Annotation<'rag' | 'web_search' | 'direct' | null>({ reducer: (_l, r) => r, default: () => null }),
  confidence: Annotation<'high' | 'medium' | 'low' | null>({ reducer: (_l, r) => r, default: () => null }),

  error: Annotation<string | null>({ reducer: (_l, r) => r, default: () => null }),
})

export type AgentState = typeof AgentAnnotation.State
export type AgentUpdate = typeof AgentAnnotation.Update

export const initialState: AgentState = {
  userQuery: '',
  conversationHistory: [],
  intent: null,
  retrievedChunks: [],
  webSearchResults: [],
  finalAnswer: '',
  sources: [],
  decisionPath: null,
  confidence: null,
  error: null,
}

