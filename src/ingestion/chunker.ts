import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters'
import { v4 as uuid } from 'uuid'
import type { RawDocument, DocumentChunk } from '../types/index.js'

export async function chunkDocuments(docs: RawDocument[]): Promise<DocumentChunk[]> {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 512,
    chunkOverlap: 64,
  })

  const allChunks: DocumentChunk[] = []

  for (const doc of docs) {
    const texts = await splitter.splitText(doc.content)
    const total = texts.length
    const chunks: DocumentChunk[] = texts.map((text: string, i: number) => ({
      id: uuid(),
      documentId: doc.id,
      content: text,
      chunkIndex: i,
      metadata: {
        sourceType: doc.sourceType,
        sourceUrl: doc.sourceUrl,
        title: doc.title,
        author: doc.author,
        publishedAt: doc.publishedAt,
        ingestedAt: doc.ingestedAt,
        tags: doc.tags,
        chunkIndex: i,
        totalChunks: total,
        documentId: doc.id,
      },
    }))
    allChunks.push(...chunks)
  }

  return allChunks
}

