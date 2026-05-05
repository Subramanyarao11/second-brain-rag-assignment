import { describe, expect, it } from 'vitest'
import { chunkDocuments } from './ingestion/chunker.js'

describe('smoke', () => {
  it('chunks a document into at least one chunk', async () => {
    const chunks = await chunkDocuments([
      {
        id: 'doc1',
        content: 'hello world',
        sourceType: 'other',
        ingestedAt: new Date().toISOString(),
      },
    ])
    expect(chunks.length).toBeGreaterThan(0)
  })
})

