import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 3000),
  docsRoot: process.env.AIA_DOCS_ROOT || "E:\\AIAgent",
  chromaUrl: process.env.CHROMA_URL || "http://127.0.0.1:8000",
  chromaCollection: process.env.CHROMA_COLLECTION || "agentui_docs",
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434",
  ollamaChatModel: process.env.OLLAMA_CHAT_MODEL || "llama3.1:8b",
  ollamaEmbedModel: process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text",
  topK: Number(process.env.TOP_K || 6),
};

export function toFileUrl(path) {
  return `file:///${path.replace(/\\/g, "/")}`;
}
