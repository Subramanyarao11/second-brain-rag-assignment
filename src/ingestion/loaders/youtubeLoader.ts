import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import { YoutubeTranscript } from 'youtube-transcript'
import type { RawDocument } from '../../types/index.js'

const URLS_FILE = path.resolve(process.cwd(), 'data', 'youtube-urls.txt')
const CACHE_DIR = path.resolve(process.cwd(), 'data', 'cache', 'youtube')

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

function extractVideoId(input: string): string | null {
  const idOnly = input.match(/^[a-zA-Z0-9_-]{11}$/)?.[0]
  if (idOnly) return idOnly

  const watch = input.match(/[?&]v=([a-zA-Z0-9_-]{11})/)?.[1]
  if (watch) return watch

  const short = input.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/)?.[1]
  if (short) return short

  const embed = input.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/)?.[1]
  if (embed) return embed

  return null
}

function formatTimestamp(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

async function fetchTitle(videoUrl: string): Promise<string | undefined> {
  try {
    const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(videoUrl)}&format=json`
    const res = await fetch(url)
    if (!res.ok) return undefined
    const data = (await res.json()) as any
    return data?.title
  } catch {
    return undefined
  }
}

export async function youtubeLoader(): Promise<RawDocument[]> {
  const inputs = await readLinesIfExists(URLS_FILE)
  if (inputs.length === 0) return []

  await fs.mkdir(CACHE_DIR, { recursive: true })
  const docs: RawDocument[] = []

  for (const input of inputs) {
    const videoId = extractVideoId(input)
    if (!videoId) continue
    const videoUrl = input.startsWith('http') ? input : `https://www.youtube.com/watch?v=${videoId}`

    const cachePath = path.join(CACHE_DIR, `${videoId}.json`)
    const docId = crypto.createHash('md5').update(videoId).digest('hex')

    try {
      let transcript: any
      try {
        transcript = JSON.parse(await fs.readFile(cachePath, 'utf8'))
      } catch {
        transcript = await YoutubeTranscript.fetchTranscript(videoId)
        await fs.writeFile(cachePath, JSON.stringify(transcript, null, 2), 'utf8')
      }

      const title = await fetchTitle(videoUrl)

      const content = (transcript ?? [])
        .map((seg: any) => {
          const seconds = (seg.offset ?? 0) / 1000
          return `[${formatTimestamp(seconds)}] ${String(seg.text ?? '').trim()}`
        })
        .filter(Boolean)
        .join('\n')
        .trim()

      if (!content) continue

      docs.push({
        id: docId,
        content,
        sourceType: 'youtube',
        sourceUrl: videoUrl,
        title,
        ingestedAt: new Date().toISOString(),
      })
    } catch (err) {
      console.warn(`YouTube loader skipped ${input}:`, (err as Error).message)
      continue
    }
  }

  return docs
}

