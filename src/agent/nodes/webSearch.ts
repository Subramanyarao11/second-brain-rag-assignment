import type { AgentState } from '../state.js'
import { config } from '../../config/index.js'

export async function webSearchNode(state: AgentState): Promise<Partial<AgentState>> {
  const query = state.intent?.query ?? state.userQuery

  if (!config.tavilyApiKey) {
    return {
      webSearchResults: [],
      decisionPath: 'web_search',
      error: 'webSearch: TAVILY_API_KEY missing',
    }
  }

  try {
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: config.tavilyApiKey,
        query,
        max_results: 3,
        search_depth: 'basic',
      }),
    })

    const data = (await response.json()) as any
    const results = (data.results ?? []).map((r: any) => `Source: ${r.url}\n${r.content}`)

    return { webSearchResults: results, decisionPath: 'web_search' }
  } catch (err: any) {
    return { webSearchResults: [], decisionPath: 'web_search', error: `webSearch: ${err?.message ?? String(err)}` }
  }
}

