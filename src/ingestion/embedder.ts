import OpenAI from 'openai'
import { config } from '../config/index.js'

const client = new OpenAI({ apiKey: config.openaiApiKey })

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

async function withBackoff<T>(fn: () => Promise<T>, maxRetries = 6): Promise<T> {
  let attempt = 0
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      return await fn()
    } catch (err: any) {
      const status = err?.status ?? err?.response?.status
      if (status !== 429 || attempt >= maxRetries) throw err
      const backoff = Math.min(30_000, 500 * 2 ** attempt)
      await sleep(backoff)
      attempt++
    }
  }
}

export async function embedTexts(texts: string[]): Promise<number[][]> {
  const BATCH_SIZE = 100
  const embeddings: number[][] = []

  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE)
    const batchNum = Math.floor(i / BATCH_SIZE) + 1
    const totalBatches = Math.ceil(texts.length / BATCH_SIZE)
    console.log(`Embedding batch ${batchNum}/${totalBatches}...`)

    const response = await withBackoff(() =>
      client.embeddings.create({
        model: config.embeddingModel,
        input: batch,
      }),
    )

    embeddings.push(...response.data.map((d) => d.embedding))
  }

  return embeddings
}

