import fs from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import pdf from 'pdf-parse'
import type { RawDocument } from '../../types/index.js'

const PDF_DIR = path.resolve(process.cwd(), 'data', 'pdfs')

export async function pdfLoader(): Promise<RawDocument[]> {
  let entries: string[] = []
  try {
    entries = await fs.readdir(PDF_DIR)
  } catch {
    return []
  }

  const pdfFiles = entries.filter((f) => f.toLowerCase().endsWith('.pdf'))
  const docs: RawDocument[] = []

  for (const file of pdfFiles) {
    const filePath = path.join(PDF_DIR, file)
    const stat = await fs.stat(filePath)
    const id = crypto.createHash('md5').update(filePath).digest('hex')

    const buffer = await fs.readFile(filePath)
    const parsed = await pdf(buffer)
    const content = (parsed.text ?? '').replace(/\r\n/g, '\n').trim()
    if (!content) continue

    // Guardrail: if a PDF is mostly images, extraction can be near-empty.
    // Keep it, but warn so users know OCR may be required for better results.
    if (content.length < 2000) {
      console.warn(`[pdfLoader] Low extracted text for "${file}". This PDF may be scanned/image-based; consider OCR.`)
    }

    docs.push({
      id,
      content,
      sourceType: 'pdf',
      title: path.basename(file, '.pdf'),
      publishedAt: stat.mtime.toISOString(),
      ingestedAt: new Date().toISOString(),
    })
  }

  return docs
}

