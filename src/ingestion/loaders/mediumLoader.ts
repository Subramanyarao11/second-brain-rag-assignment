import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { extract } from '@extractus/article-extractor'
import type { RawDocument } from '../../types/index.js'

const URLS_FILE = path.resolve(process.cwd(), 'data', 'medium-urls.txt')
const CACHE_DIR = path.resolve(process.cwd(), 'data', 'cache', 'medium')

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function stripHtml(input: string) {
  return input
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

async function readLinesIfExists(filePath: string): Promise<string[]> {
  try {
    const raw = await fs.readFile(filePath, 'utf8')
    return raw
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0 && !l.startsWith('#'))
  } catch {
    return []
  }
}

export async function mediumLoader(): Promise<RawDocument[]> {
  const urls = await readLinesIfExists(URLS_FILE)
  if (urls.length === 0) return []

  await fs.mkdir(CACHE_DIR, { recursive: true })
  const docs: RawDocument[] = []

  for (const url of urls) {
    const urlHash = crypto.createHash('md5').update(url).digest('hex')
    const cachePath = path.join(CACHE_DIR, `${urlHash}.json`)

    try {
      let article: any
      try {
        const cached = await fs.readFile(cachePath, 'utf8')
        article = JSON.parse(cached)
      } catch {
        article = await extract(url)
        await fs.writeFile(cachePath, JSON.stringify(article, null, 2), 'utf8')
        await sleep(1000)
      }

      const content = stripHtml(article?.content ?? '')
      if (!content) continue

      docs.push({
        id: urlHash,
        content,
        sourceType: 'medium',
        sourceUrl: article?.url ?? url,
        title: article?.title ?? undefined,
        author: article?.author ?? undefined,
        publishedAt: article?.published ?? undefined,
        ingestedAt: new Date().toISOString(),
      })
    } catch (err) {
      console.warn(`Medium loader skipped ${url}:`, (err as Error).message)
      continue
    }
  }

  return docs
}

