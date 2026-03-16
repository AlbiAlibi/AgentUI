import path from "node:path";
import fs from "node:fs/promises";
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

function toSafeAbsoluteDocPath(relativeDocPath) {
  const normalized = `${relativeDocPath || ""}`.replace(/\\/g, "/").replace(/^\/+/, "");
  const root = path.resolve(config.docsRoot);
  const absolute = path.resolve(root, normalized);
  const rootWithSep = `${root}${path.sep}`;
  if (absolute !== root && !absolute.startsWith(rootWithSep)) return null;
  if (!absolute.toLowerCase().endsWith(".md")) return null;
  return absolute;
}

const execFileAsync = promisify(execFile);
const STARTUP_TEST_COMMANDS = new Set(["ready to work", "are you ready to work"]);

function normalizeCommand(text) {
  return text
    .toLowerCase()
    .replace(/[?!.,;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isStartupTestCommand(message) {
  return STARTUP_TEST_COMMANDS.has(normalizeCommand(message));
}

async function buildStartupTestAnswer() {
  const [chroma, ollama] = await Promise.all([healthCheckChroma(), healthCheckOllama()]);
  const ok = chroma && ollama;
  const readiness = ok
    ? "Ready to work. Initialization test passed."
    : "Initialization check failed. One or more required services are offline.";

  return {
    answer: [
      readiness,
      `- ChromaDB: ${chroma ? "online" : "offline"}`,
      `- Ollama: ${ollama ? "online" : "offline"}`,
      "Use this command as a startup test before normal documentation questions.",
    ].join("\n"),
    citations: [],
    chunksUsed: 0,
    refused: false,
    startupCheck: { ok, chroma, ollama },
  };
}

async function runIngestionScript() {
  const scriptPath = path.resolve("scripts/ingest-docs.js");
  await execFileAsync(process.execPath, [scriptPath], { cwd: path.resolve(".") });
}

app.get("/api/health", async (_req, res) => {
  const [chroma, ollama] = await Promise.all([healthCheckChroma(), healthCheckOllama()]);
  res.json({ ok: chroma && ollama, chroma, ollama });
});

app.get("/api/docs/view", async (req, res) => {
  try {
    const relativePath = `${req.query.path || ""}`;
    const absolutePath = toSafeAbsoluteDocPath(relativePath);
    if (!absolutePath) {
      return res.status(400).json({ error: "Invalid documentation path." });
    }

    const content = await fs.readFile(absolutePath, "utf8");
    const relative = path.relative(path.resolve(config.docsRoot), absolutePath).replace(/\\/g, "/");
    return res.json({ ok: true, path: relative, content });
  } catch (error) {
    return res.status(404).json({ ok: false, error: "Documentation file not found." });
  }
});

app.get("/viewer", (_req, res) => {
  res.sendFile(path.resolve("public/viewer.html"));
});

app.post("/api/chat", async (req, res) => {
  try {
    const message = `${req.body?.message || ""}`.trim();
    if (!message) return res.status(400).json({ error: "message is required" });

    if (isStartupTestCommand(message)) {
      const startup = await buildStartupTestAnswer();
      return res.json(startup);
    }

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
