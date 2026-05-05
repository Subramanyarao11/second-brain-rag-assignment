import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import * as cheerio from 'cheerio'
import type { RawDocument } from '../../types/index.js'

const NOTES_DIR = path.resolve(process.cwd(), 'data', 'notes')

export async function notesLoader(): Promise<RawDocument[]> {
  let entries: string[] = []
  try {
    entries = await fs.readdir(NOTES_DIR)
  } catch {
    return []
  }

  const htmlFiles = entries.filter((f) => f.toLowerCase().endsWith('.html'))
  const docs: RawDocument[] = []

  for (const file of htmlFiles) {
    const filePath = path.join(NOTES_DIR, file)
    const id = crypto.createHash('md5').update(filePath).digest('hex')
    const stat = await fs.stat(filePath)
    const html = await fs.readFile(filePath, 'utf8')

    const $ = cheerio.load(html)
    const title = $('h1').first().text().trim() || $('title').first().text().trim() || path.basename(file, '.html')
    const bodyText = $('body').text()

    const content = bodyText
      .replace(/\r\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()

    if (!content) continue

    docs.push({
      id,
      content,
      sourceType: 'apple_notes',
      title,
      publishedAt: stat.mtime.toISOString(),
      ingestedAt: new Date().toISOString(),
    })
  }

  return docs
}

