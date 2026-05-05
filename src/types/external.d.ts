declare module '@extractus/article-extractor' {
  export function extract(url: string): Promise<{
    title?: string
    content?: string
    author?: string
    published?: string
    url?: string
  } | null>
}

