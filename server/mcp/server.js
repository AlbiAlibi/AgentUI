import { mcpCallTool, mcpListTools } from "./tools.js";

function success(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function failure(id, message) {
  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32000, message },
  };
}

export async function handleMcp(req, res) {
  const body = req.body || {};
  const { id = null, method, params = {} } = body;

  try {
    if (method === "initialize") {
      return res.json(
        success(id, {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "agentui-mcp", version: "1.0.0" },
        }),
      );
    }

    if (method === "tools/list") {
      const tools = await mcpListTools();
      return res.json(success(id, { tools }));
    }

    if (method === "tools/call") {
      const name = params.name;
      const args = params.arguments || {};
      const data = await mcpCallTool(name, args);
      return res.json(
        success(id, {
          content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
        }),
      );
    }

    return res.json(failure(id, `Unsupported MCP method: ${method}`));
  } catch (error) {
    return res.json(failure(id, error.message || "MCP server error"));
  }
}
