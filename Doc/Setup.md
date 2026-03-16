# Setup

## Prerequisites

- Node.js 20+
- Running ChromaDB instance (default `http://127.0.0.1:8000`)
- Running Ollama instance on LAN (default `http://192.168.0.10:11434`)

## Installation

1. Copy env template:
   - `.env.example` -> `.env`
2. Configure:
   - `AIA_DOCS_ROOT=E:\AIAgent`
   - `CHROMA_URL=...`
   - `OLLAMA_BASE_URL=...`
3. Install dependencies:
   - `npm install`

## Run

- Start server: `npm run dev`
- Open UI: `http://localhost:3000`

## Ingest Documentation

- Run one-time ingestion:
  - `npm run ingest`
- Or use API:
  - `POST /api/ingest`

## Validate Strict RAG

1. Ask a question in chat that has known answer in indexed markdown.
2. Confirm response includes `Citations:` section with source links.
3. Ask out-of-scope question and verify refusal behavior.
