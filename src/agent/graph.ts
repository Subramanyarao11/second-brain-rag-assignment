import { END, START, StateGraph } from '@langchain/langgraph'
import { AgentAnnotation } from './state.js'
import { intentClassifierNode } from './nodes/intentClassifier.js'
import { retrieverNode } from './nodes/retriever.js'
import { webSearchNode } from './nodes/webSearch.js'
import { responseGeneratorNode } from './nodes/responseGenerator.js'
import { routeAfterClassification } from './router.js'

export function buildGraph() {
  return new StateGraph(AgentAnnotation)
    .addNode('intentClassifier', intentClassifierNode)
    .addNode('retriever', retrieverNode)
    .addNode('webSearch', webSearchNode)
    .addNode('responseGenerator', responseGeneratorNode)
    .addEdge(START, 'intentClassifier')
    .addConditionalEdges('intentClassifier', routeAfterClassification, {
      retriever: 'retriever',
      webSearch: 'webSearch',
      responseGenerator: 'responseGenerator',
    })
    .addEdge('retriever', 'responseGenerator')
    .addEdge('webSearch', 'responseGenerator')
    .addEdge('responseGenerator', END)
    .compile()
}

export const agent = buildGraph()

