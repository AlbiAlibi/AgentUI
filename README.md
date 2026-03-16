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

## After PC Restart

Start services in two separate PowerShell terminals:

1. Terminal A (ChromaDB):
   - `cd E:\Documents\PythonProjects\AgentUI`
   - `& "$env:LocalAppData\Programs\Python\Python312\Scripts\chroma.exe" run --host 127.0.0.1 --port 8000 --path "E:\Documents\PythonProjects\AgentUI\data\chroma"`
2. Terminal B (AgentUI app):
   - `cd E:\Documents\PythonProjects\AgentUI`
   - `npm run dev`
