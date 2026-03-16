import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { retrieveContext } from "./rag/retriever.js";
import { buildStrictAnswer } from "./rag/answer.js";
import { healthCheckChroma } from "./rag/chroma.js";
import { healthCheckOllama } from "./services/ollama.js";
import {
  executeFunction,
  listFunctions,
  refreshFunctionExplanations,
} from "./services/functionRegistry.js";
import { handleMcp } from "./mcp/server.js";

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static(path.resolve("public")));

const execFileAsync = promisify(execFile);

async function runIngestionScript() {
  const scriptPath = path.resolve("scripts/ingest-docs.js");
  await execFileAsync(process.execPath, [scriptPath], { cwd: path.resolve(".") });
}

app.get("/api/health", async (_req, res) => {
  const [chroma, ollama] = await Promise.all([healthCheckChroma(), healthCheckOllama()]);
  res.json({ ok: chroma && ollama, chroma, ollama });
});

app.post("/api/chat", async (req, res) => {
  try {
    const message = `${req.body?.message || ""}`.trim();
    if (!message) return res.status(400).json({ error: "message is required" });

    const chunks = await retrieveContext(message);
    const answer = await buildStrictAnswer(message, chunks);
    return res.json(answer);
  } catch (error) {
    return res.status(500).json({ error: error.message || "chat failed" });
  }
});

app.post("/api/ingest", async (_req, res) => {
  try {
    await runIngestionScript();
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, error: error.message || "ingest failed" });
  }
});

app.get("/api/functions", async (_req, res) => {
  try {
    const registry = await listFunctions();
    res.json(registry);
  } catch (error) {
    res.status(500).json({ error: error.message || "cannot load functions" });
  }
});

app.post("/api/functions/explanations/refresh", async (_req, res) => {
  try {
    const functions = await refreshFunctionExplanations();
    res.json({ ok: true, functions });
  } catch (error) {
    res.status(500).json({ error: error.message || "refresh failed" });
  }
});

app.post("/api/functions/:id/execute", async (req, res) => {
  try {
    const data = await executeFunction(req.params.id, req.body || {});
    res.json({ ok: true, ...data });
  } catch (error) {
    res.status(400).json({ ok: false, error: error.message || "execution failed" });
  }
});

app.post("/mcp", handleMcp);

app.listen(config.port, () => {
  console.log(`AgentUI running on http://localhost:${config.port}`);
});
