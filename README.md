# AgentUI

JavaScript chat application with:

- Windowed UI
- MCP server endpoint
- Strict RAG via ChromaDB + Ollama (LAN)
- Per-answer citations to original docs
- Editable function registry + execute button in chat UI

## Single Source of Truth

- `Doc/Plan.md`

## Documentation

- `Doc/Architecture.md`
- `Doc/API.md`
- `Doc/Setup.md`

## Quick Start

1. Copy `.env.example` to `.env`
2. Set Ollama and ChromaDB endpoints
3. Run `npm install`
4. Run `npm run ingest`
5. Run `npm run dev`
