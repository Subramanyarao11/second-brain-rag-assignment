import { z } from 'zod'
import 'dotenv/config'

const configSchema = z.object({
  openaiApiKey: z.string().min(1),
  tavilyApiKey: z.string().min(1).optional(),
  chromaUrl: z.string().default('http://localhost:8000'),
  chromaCollection: z.string().default('second_brain'),
  topKResults: z.coerce.number().default(5),
  embeddingModel: z.string().default('text-embedding-3-small'),
  openaiModel: z.string().default('gpt-4o'),
  apiPort: z.coerce.number().default(3001),
})

export const config = configSchema.parse({
  openaiApiKey: process.env.OPENAI_API_KEY,
  tavilyApiKey: process.env.TAVILY_API_KEY || undefined,
  chromaUrl: process.env.CHROMA_URL,
  chromaCollection: process.env.CHROMA_COLLECTION,
  topKResults: process.env.TOP_K_RESULTS,
  embeddingModel: process.env.EMBEDDING_MODEL,
  openaiModel: process.env.OPENAI_MODEL,
  apiPort: process.env.API_PORT,
})

