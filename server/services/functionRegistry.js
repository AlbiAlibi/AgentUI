import fs from "node:fs/promises";
import path from "node:path";
import { chatWithContext } from "./ollama.js";

const registryPath = path.resolve("data/functions.registry.json");

async function readRegistry() {
  const raw = await fs.readFile(registryPath, "utf8");
  return JSON.parse(raw);
}

async function writeRegistry(content) {
  await fs.writeFile(registryPath, JSON.stringify(content, null, 2), "utf8");
}

async function generateExplanation(fn) {
  const prompt = [
    "You are writing a one paragraph explanation for a project function.",
    "Keep it practical and concise. Mention when to use it.",
    "",
    `Function ID: ${fn.id}`,
    `Function name: ${fn.name}`,
    `Description: ${fn.description}`,
    `Input schema: ${JSON.stringify(fn.inputSchema || {}, null, 2)}`,
  ].join("\n");

  return chatWithContext([{ role: "user", content: prompt }]);
}

const functionHandlers = {
  "project.health-check": async () => ({
    ok: true,
    message: "AgentUI backend is reachable.",
    timestamp: new Date().toISOString(),
  }),
  "docs.trigger-ingest": async () => ({
    ok: true,
    message: "Use POST /api/ingest to run ingestion from E:\\AIAgent.",
  }),
};

export async function listFunctions() {
  return readRegistry();
}

export async function refreshFunctionExplanations() {
  const registry = await readRegistry();
  const updated = [];
  for (const fn of registry.functions) {
    if (!fn.enabled) {
      updated.push(fn);
      continue;
    }
    const explanation = await generateExplanation(fn);
    updated.push({ ...fn, explanation: explanation.trim() });
  }
  const next = { ...registry, functions: updated };
  await writeRegistry(next);
  return next.functions;
}

export async function executeFunction(id, payload = {}) {
  const registry = await readRegistry();
  const fn = registry.functions.find((item) => item.id === id && item.enabled);
  if (!fn) {
    throw new Error(`Function not found or disabled: ${id}`);
  }

  const handler = functionHandlers[id];
  if (!handler) {
    throw new Error(`No runtime handler for function: ${id}`);
  }

  const result = await handler(payload);
  return { function: fn, result };
}
