import type { AgentState } from './state.js'

export function routeAfterClassification(state: AgentState): string {
  if (state.error) return 'responseGenerator'
  switch (state.intent?.intent) {
    case 'rag':
      return 'retriever'
    case 'web_search':
      return 'webSearch'
    case 'direct':
      return 'responseGenerator'
    default:
      return 'retriever'
  }
}

