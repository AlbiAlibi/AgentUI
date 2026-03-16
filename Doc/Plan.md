# AgentUI Implementation Plan

## 1) Objective

Build a JavaScript application named **AgentUI** that provides:

- A windowed chat UI for AI interaction
- A backend API with strict Retrieval-Augmented Generation (RAG)
- Integration with an MCP server
- Integration with local ChromaDB
- Integration with Ollama hosted on a local network machine
- Citation links to original documentation on every AI answer
- A chat action button to execute project functions
- An editable function registry with AI-generated explanations

This file is the single source of truth for project implementation.

## 2) Architecture Alignment (from E:\AIAgent markdown)

The implementation follows these principles derived from course materials:

- **Specialized agent behavior**: keep scope constrained to documentation QA and explicit tool execution.
- **Tool independence**: function registry tools are executable outside core chat logic.
- **Separation of concerns**: split ingestion, retrieval, answer generation, UI, and tool execution.
- **Structured API surface**: explicit endpoints for chat, ingestion, retrieval health, and function execution.
- **Consistent document format**: unified record structure for indexed documents and retrieval context.
- **Strict RAG discipline**: answer generation only from retrieved documentation context with references.

## 3) Project Structure

```
AgentUI/
  Doc/
    Plan.md
    Architecture.md
    API.md
    Setup.md
  data/
    functions.registry.json
  scripts/
    ingest-docs.js
  server/
    index.js
    config.js
    rag/
      chroma.js
      embedding.js
      retriever.js
      answer.js
    services/
      ollama.js
      functionRegistry.js
    mcp/
      server.js
      tools.js
  public/
    index.html
    styles.css
    app.js
  .env.example
  package.json
  README.md
```

## 4) Core Functional Requirements

### 4.1 Chat App

- Browser-based windowed chat interface
- User prompt input and streaming/non-streaming assistant responses
- Citation section for each answer
- Action button for executing selected registered project function

### 4.2 MCP Server

- Provide an MCP server with tool definitions and execution handlers
- Expose at `/mcp` endpoint
- Include tools for:
  - listing registered functions
  - executing function by id
  - listing indexed documents metadata

### 4.3 Strict RAG with ChromaDB + Network Ollama

- Ingest markdown files from `E:\AIAgent`
- Chunk markdown with source metadata (`sourcePath`, `sourceUri`, `chunkId`)
- Store embeddings + metadata in ChromaDB (local instance)
- Retrieve top-k chunks for each user query
- If no relevant chunks, return refusal message (no freeform knowledge)
- Generate answer via Ollama on LAN host using only retrieved chunks
- Always append citations referencing original document path/URI

### 4.4 Function Registry + Explanations

- Registry stored in editable JSON file: `data/functions.registry.json`
- Each function record includes:
  - `id`
  - `name`
  - `description`
  - `explanation` (AI-generated and cached)
  - `enabled`
  - `inputSchema`
- Backend endpoint to regenerate missing explanations via Ollama
- UI shows registry, explanation, and execute action

## 5) API Design

- `POST /api/chat`
  - input: `{ message: string }`
  - flow: retrieve context -> strict answer generation -> return `{ answer, citations, chunksUsed }`
- `POST /api/ingest`
  - triggers ingestion from `E:\AIAgent`
- `GET /api/functions`
  - returns function registry with explanations
- `POST /api/functions/:id/execute`
  - executes selected function with optional payload
- `POST /api/functions/explanations/refresh`
  - regenerate function explanations
- `GET /api/health`
  - checks server/chroma/ollama connectivity
- `POST /mcp`
  - MCP tool interaction endpoint

## 6) Strict RAG Rules

1. No answer generation without retrieved context.
2. Prompt enforces: "Use only provided context."
3. Include a refusal template when evidence is insufficient.
4. Every response includes at least one citation from retrieved chunks.
5. Citations use document references (absolute file path or mapped URI).

## 7) Environment and Configuration

Use environment variables:

- `PORT` (default 3000)
- `AIA_DOCS_ROOT=E:\AIAgent`
- `CHROMA_URL=http://127.0.0.1:8000`
- `CHROMA_COLLECTION=agentui_docs`
- `OLLAMA_BASE_URL=http://<LAN_PC_IP>:11434`
- `OLLAMA_CHAT_MODEL=qwen2.5-coder:32b-instruct-q4_K_M`
- `OLLAMA_EMBED_MODEL=nomic-embed-text`
- `TOP_K=6`

Deployment note (2026-03-16):

- Remote Ollama host configured and verified at `http://134.21.16.232:11434` (`CHIMPC051410.unifr.ch`)
- Windows Firewall inbound rule created for TCP `11434` (Domain/Private)
- `OLLAMA_HOST` configured as `0.0.0.0:11434` on model host
- Cross-machine connectivity test passed from project PC via `GET /api/tags`
- Required models confirmed on remote host:
  - `qwen2.5-coder:32b-instruct-q4_K_M`
  - `nomic-embed-text`
- End-to-end runtime smoke test successful:
  - ChromaDB reachable on `http://127.0.0.1:8000`
  - AgentUI reachable on `http://localhost:3000`
  - Chat flow returns answers from remote Ollama host

## 8) Implementation Sequence

1. Create project scaffold and dependencies.
2. Implement config + services (Ollama, Chroma, registry).
3. Implement ingestion script for `E:\AIAgent`.
4. Implement strict retriever + answer pipeline.
5. Implement REST API and MCP endpoint.
6. Implement windowed chat UI + action button + function panel.
7. Add docs in `/Doc` and usage guide in `README.md`.
8. Verify lint/basic runtime checks.

## 9) Validation Checklist

- [ ] `Doc/Plan.md` created before code
- [ ] Markdown ingestion from `E:\AIAgent` works
- [ ] ChromaDB stores and retrieves chunks
- [x] Ollama network connectivity works
- [ ] Chat answers only use retrieved docs
- [ ] Every answer includes citations
- [ ] Function registry is editable and executable from UI
- [ ] MCP tools are available and callable
- [ ] All detailed docs located in `/Doc`
