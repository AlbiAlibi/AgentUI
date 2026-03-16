import { executeFunction, listFunctions } from "../services/functionRegistry.js";
import { getCollection } from "../rag/chroma.js";

export async function mcpListTools() {
  const fns = await listFunctions();
  return [
    {
      name: "list_functions",
      description: "List editable executable functions in AgentUI registry.",
      inputSchema: { type: "object", properties: {} },
    },
    {
      name: "execute_function",
      description: "Execute a function from registry by function id.",
      inputSchema: {
        type: "object",
        properties: {
          id: { type: "string" },
          payload: { type: "object" },
        },
        required: ["id"],
      },
    },
    {
      name: "list_indexed_docs",
      description: "List metadata of indexed documents from ChromaDB collection.",
      inputSchema: { type: "object", properties: {} },
    },
    {
      name: "registry_summary",
      description: `Registry currently contains ${fns.functions?.length ?? fns.length} entries.`,
      inputSchema: { type: "object", properties: {} },
    },
  ];
}

export async function mcpCallTool(name, args = {}) {
  if (name === "list_functions") {
    const registry = await listFunctions();
    return registry;
  }

  if (name === "execute_function") {
    return executeFunction(args.id, args.payload || {});
  }

  if (name === "list_indexed_docs") {
    const collection = await getCollection();
    const rows = await collection.get({ include: ["metadatas"], limit: 500 });
    const docs = (rows.metadatas || []).map((meta) => ({
      sourcePath: meta?.sourcePath,
      sourceUri: meta?.sourceUri,
      chunkId: meta?.chunkId,
    }));
    return { count: docs.length, docs };
  }

  throw new Error(`Unknown MCP tool: ${name}`);
}
