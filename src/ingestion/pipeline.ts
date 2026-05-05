import { notesLoader } from './loaders/notesLoader.js'
import { mediumLoader } from './loaders/mediumLoader.js'
import { youtubeLoader } from './loaders/youtubeLoader.js'
import { pdfLoader } from './loaders/pdfLoader.js'
import { chunkDocuments } from './chunker.js'
import { embedTexts } from './embedder.js'
import { upsertChunks } from './vectorStore.js'

export async function runIngestionPipeline(): Promise<void> {
  console.log('=== Starting ingestion pipeline ===')

  const [notes, articles, videos, pdfs] = await Promise.all([
    notesLoader(),
    mediumLoader(),
    youtubeLoader(),
    pdfLoader(),
  ])

  const allDocs = [...notes, ...articles, ...videos, ...pdfs]
  console.log(`Loaded ${allDocs.length} documents total`)
  if (allDocs.length === 0) {
    console.log('No documents found. Add data under data/ and rerun.')
    return
  }

  const chunks = await chunkDocuments(allDocs)
  console.log(`Created ${chunks.length} chunks`)
  if (chunks.length === 0) {
    console.log('No chunks created (empty content).')
    return
  }

  const embeddings = await embedTexts(chunks.map((c) => c.content))
  await upsertChunks(chunks, embeddings)

  console.log('=== Ingestion complete ===')
}

