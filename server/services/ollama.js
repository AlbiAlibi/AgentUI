import { config } from "../config.js";

async function postJson(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Request failed (${response.status}): ${body}`);
  }

  return response.json();
}

export async function embedText(text) {
  const data = await postJson(`${config.ollamaBaseUrl}/api/embeddings`, {
    model: config.ollamaEmbedModel,
    prompt: text,
  });

  if (!Array.isArray(data.embedding)) {
    throw new Error("Ollama embedding response missing embedding array.");
  }

  return data.embedding;
}

export async function chatWithContext(messages) {
  const data = await postJson(`${config.ollamaBaseUrl}/api/chat`, {
    model: config.ollamaChatModel,
    messages,
    stream: false,
  });

  return data?.message?.content || "";
}

export async function healthCheckOllama() {
  const response = await fetch(`${config.ollamaBaseUrl}/api/tags`);
  if (!response.ok) return false;
  return true;
}
