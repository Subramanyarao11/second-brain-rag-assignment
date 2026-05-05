import readline from 'node:readline'
import { agent } from '../src/agent/graph.js'
import { initialState } from '../src/agent/state.js'
import type { ChatMessage } from '../src/types/index.js'

const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
const history: ChatMessage[] = []

function ask() {
  rl.question('\nYou: ', async (query) => {
    if (query.toLowerCase() === 'exit') {
      rl.close()
      return
    }

    const result = await agent.invoke({
      ...initialState,
      userQuery: query,
      conversationHistory: history,
    })

    console.log(`\nAssistant [${result.decisionPath ?? 'unknown'} | ${result.confidence ?? 'unknown'}]: ${result.finalAnswer}`)

    if (result.sources.length > 0) {
      console.log('\nSources:')
      result.sources.forEach((s) =>
        console.log(
          `  - ${(s.metadata.title ?? s.metadata.sourceUrl ?? 'Untitled')} (${s.metadata.sourceType}) — score: ${s.score.toFixed(2)}`,
        ),
      )
    }

    history.push({ role: 'user', content: query })
    history.push({ role: 'assistant', content: result.finalAnswer })

    ask()
  })
}

console.log('Second Brain CLI — type "exit" to quit')
ask()

