# API

## Health

### `GET /api/health`

Returns service availability status.

```json
{
  "ok": true,
  "chroma": true,
  "ollama": true
}
```

## Chat

### `POST /api/chat`

Body:

```json
{ "message": "question from user" }
```

Response:

```json
{
  "answer": "...strict answer...\n\nCitations:\n- file:///E:/AIAgent/....md",
  "citations": [{ "sourcePath": "E:\\AIAgent\\...", "sourceUri": "file:///E:/AIAgent/..." }],
  "chunksUsed": 4,
  "refused": false
}
```

## Ingestion

### `POST /api/ingest`

Runs markdown ingestion script over `AIA_DOCS_ROOT`.

## Function Registry

### `GET /api/functions`

Returns editable function registry.

### `POST /api/functions/explanations/refresh`

Regenerates AI explanations for enabled functions.

### `POST /api/functions/:id/execute`

Executes one registered function.

## MCP Endpoint

### `POST /mcp`

MCP JSON-RPC methods:

- `initialize`
- `tools/list`
- `tools/call`

Available tools:

- `list_functions`
- `execute_function`
- `list_indexed_docs`
