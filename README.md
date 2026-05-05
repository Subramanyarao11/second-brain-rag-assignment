## Capstone Project — Agentic AI System (Personal Second Brain)

This repository is a complete **agentic RAG system** built for the capstone **“Agentic AI System”** assignment.

It solves a real problem: **my notes + saved articles + YouTube transcripts + PDFs are scattered across sources and hard to search**. This app ingests them into a vector database and provides a chat UI that answers with **citations**.

---

## What this project does

- **Ingests personal knowledge** from:
  - Apple Notes exports (`data/notes/*.html`)
  - Medium/article URLs (`data/medium-urls.txt`)
  - YouTube URLs/transcripts (`data/youtube-urls.txt`)
  - PDFs (`data/pdfs/*.pdf`)
- **Chunks + embeds** documents and stores them in **ChromaDB** (local, persistent via Docker)
- Runs an **agentic LangGraph workflow** that decides between:
  - **RAG** (retrieve from vector DB)
  - **Web search** (Tavily, optional)
  - **Direct** answer (no retrieval)
- Returns answers with **source citations** and shows them in the UI.

---

## Architecture (meets assignment requirements)

### Agent workflow (LangGraph)

Nodes implemented under `src/agent/nodes/`:
- **Intent classification**: decides `rag | web_search | direct`
- **Retriever**: vector search over ChromaDB (Top‑K, similarity filtering)
- **Tool node (web search)**: Tavily search (optional; requires `TAVILY_API_KEY`)
- **Response generator**: produces final answer + confidence + decision path

Conditional routing logic: `src/agent/router.ts`

Graph assembly: `src/agent/graph.ts`

### RAG system

- **Chunking**: `RecursiveCharacterTextSplitter` (`@langchain/textsplitters`)
- **Embeddings**: OpenAI embeddings (`text-embedding-3-small`)
- **Vector DB**: ChromaDB (`chromadb` client)
- **Idempotency + stability**:
  - Medium + YouTube loaders cache results under `data/cache/*`
  - Chroma upserts are **batched** to avoid payload limits

### API + UI

- Backend API (Hono): `src/api/server.ts`
  - `GET /` (health/info)
  - `POST /chat`
  - `GET /sources`
  - `POST /ingest` (optional)
- UI (Next.js App Router): `ui/`
  - Chat + Sources panel + Markdown rendering

---

## Screenshots

![Apple Notes RAG answer (1)](docs/screenshots/01-chat-answer.png)

![Apple Notes RAG answer (2)](docs/screenshots/02-sources-panel.png)

![YouTube transcript RAG answer](docs/screenshots/03-sources-expanded.png)

![Medium/article RAG answer](docs/screenshots/04-more-sources.png)

![PDF RAG answer](docs/screenshots/05-ui-overview.png)

---

## Setup & Run

### Prereqs

- Node.js 20+
- Docker Desktop (for ChromaDB)

### 1) Configure environment

Create `.env` from `.env.example` and set at least:
- `OPENAI_API_KEY`

Optional:
- `TAVILY_API_KEY` (enables web search path)

### 2) Install backend dependencies

```bash
npm install
```

### 3) Start ChromaDB (local)

```bash
npm run chroma
```

Verify it’s running (optional):

```bash
curl http://localhost:8000/api/v1/heartbeat
```

### 4) Ingest data

Drop files/links into:
- `data/notes/` (Apple Notes HTML exports)
- `data/pdfs/` (PDFs)
- `data/medium-urls.txt` (one URL per line)
- `data/youtube-urls.txt` (one URL per line)

Then run:

```bash
npm run ingest
```

### 5) Run the API

```bash
npm run dev:api
```

API should be at:
- `http://localhost:3001/`
- `http://localhost:3001/sources`

### 6) Run the UI

```bash
cd ui
npm install
npm run dev
```

Open:
- `http://localhost:3000`

---

## Test queries (for the reviewer)

### RAG path (should cite your ingested sources)
- “Summarize my notes on React unit testing with Vitest + React Testing Library.”
- “Explain the Go slice append behavior from my notes (why append may not affect the original slice).”
- “Summarize what the ‘async/await patterns that stopped my API from freezing’ article says.”
- “From my saved videos, summarize event sourcing vs CQRS.”
- “From the PDF, summarize the chapter about caching with Redis.”

### Web search path (requires `TAVILY_API_KEY`)
- “What is the latest version of Next.js?”
- “What’s the current GPT-4o API pricing?”

### Direct path
- “What’s the difference between null and undefined in JavaScript?”

---

## What’s left / potential improvements

This meets the capstone requirements, but these are good next steps:
- **Structured JSON schemas everywhere**: we currently enforce structured JSON strongly for intent classification; we can extend this to every intermediate node + final response.
- **Streaming**: backend currently returns full JSON; can upgrade `/chat` to SSE streaming.
- **Better PDF “whole document” summaries**: add a query rewriter or multi-query retrieval to avoid retrieving a single random chunk for broad questions like “summarize the PDF.”
- **Reranking / hybrid search**: add a reranker or BM25+vector hybrid retrieval.
- **Evaluation harness**: golden Q&A set + scoring (LLM-as-judge).


