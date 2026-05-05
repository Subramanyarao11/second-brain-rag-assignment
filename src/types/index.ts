export type SourceType = 'apple_notes' | 'medium' | 'youtube' | 'pdf' | 'other'

export interface RawDocument {
  id: string // deterministic id for idempotent ingestion
  content: string
  sourceType: SourceType
  sourceUrl?: string
  title?: string
  author?: string
  publishedAt?: string // ISO date
  ingestedAt: string // ISO date
  tags?: string[]
}

export interface ChunkMetadata {
  sourceType: SourceType
  sourceUrl?: string
  title?: string
  author?: string
  publishedAt?: string
  ingestedAt: string
  tags?: string[]
  chunkIndex: number
  totalChunks: number
  documentId?: string
}

export interface DocumentChunk {
  id: string
  documentId: string
  content: string
  chunkIndex: number
  metadata: ChunkMetadata
}

export interface RetrievedChunk extends DocumentChunk {
  score: number // 0..1 similarity
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AgentResponse {
  answer: string
  sources: RetrievedChunk[]
  decisionPath: 'rag' | 'web_search' | 'direct'
  confidence: 'high' | 'medium' | 'low'
}

export interface IntentClassification {
  intent: 'rag' | 'web_search' | 'direct'
  reasoning: string
  query: string
}

