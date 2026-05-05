import { ChromaClient, IncludeEnum, type Collection } from 'chromadb'
import { config } from '../config/index.js'
import type { DocumentChunk, RetrievedChunk } from '../types/index.js'

let collection: Collection | null = null

async function getCollection(): Promise<Collection> {
  if (collection) return collection
  const client = new ChromaClient({ path: config.chromaUrl })
  collection = await client.getOrCreateCollection({
    name: config.chromaCollection,
    metadata: { 'hnsw:space': 'cosine' },
  })
  return collection
}

export async function upsertChunks(chunks: DocumentChunk[], embeddings: number[][]): Promise<void> {
  if (chunks.length === 0) return
  if (chunks.length !== embeddings.length) {
    throw new Error(`Embedding count mismatch: chunks=${chunks.length}, embeddings=${embeddings.length}`)
  }
  const col = await getCollection()

  // Chroma has a request payload limit; upsert in batches to avoid "Payload too large".
  const BATCH_SIZE = 128
  const totalBatches = Math.ceil(chunks.length / BATCH_SIZE)

  for (let i = 0; i < chunks.length; i += BATCH_SIZE) {
    const batchChunks = chunks.slice(i, i + BATCH_SIZE)
    const batchEmbeddings = embeddings.slice(i, i + BATCH_SIZE)
    const batchNum = Math.floor(i / BATCH_SIZE) + 1

    await col.upsert({
      ids: batchChunks.map((c) => c.id),
      documents: batchChunks.map((c) => c.content),
      embeddings: batchEmbeddings,
      metadatas: batchChunks.map((c) => ({
        ...c.metadata,
        documentId: c.documentId,
      })) as any,
    })

    console.log(`Upserted batch ${batchNum}/${totalBatches} (${batchChunks.length} chunks)`)
  }

  console.log(`Upserted ${chunks.length} chunks into ChromaDB (batched)`)
}

export async function queryChunks(
  queryEmbedding: number[],
  topK: number = config.topKResults,
  filter?: Record<string, string>,
): Promise<RetrievedChunk[]> {
  const col = await getCollection()
  const results = await col.query({
    queryEmbeddings: [queryEmbedding],
    nResults: topK,
    where: filter,
  })

  const ids = results.ids[0] ?? []
  const docs = results.documents?.[0] ?? []
  const metas = (results.metadatas?.[0] ?? []) as any[]
  const distances = results.distances?.[0] ?? []

  return ids.map((id, i) => {
    const meta = metas[i] ?? {}
    const distance = distances[i] ?? 1
    return {
      id,
      documentId: meta.documentId ?? '',
      content: docs[i] ?? '',
      chunkIndex: meta.chunkIndex ?? 0,
      metadata: meta,
      score: 1 - distance,
    }
  })
}

export async function getSourceSummary(): Promise<{
  totalChunks: number
  bySourceType: Record<string, number>
}> {
  const col = await getCollection()
  const all = await col.get({ include: [IncludeEnum.Metadatas] })
  const metas = (all.metadatas ?? []) as any[]
  const bySourceType: Record<string, number> = {}
  for (const m of metas) {
    const t = m?.sourceType ?? 'other'
    bySourceType[t] = (bySourceType[t] ?? 0) + 1
  }
  return { totalChunks: metas.length, bySourceType }
}

