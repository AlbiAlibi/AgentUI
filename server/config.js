import dotenv from "dotenv";
import path from "node:path";

dotenv.config();

export const config = {
  port: Number(process.env.PORT || 3000),
  docsRoot: process.env.AIA_DOCS_ROOT || "E:\\AIAgent",
  chromaUrl: process.env.CHROMA_URL || "http://127.0.0.1:8000",
  chromaCollection: process.env.CHROMA_COLLECTION || "agentui_docs",
  docsPublicBaseUrl: process.env.DOCS_PUBLIC_BASE_URL || "",
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434",
  ollamaChatModel: process.env.OLLAMA_CHAT_MODEL || "llama3.1:8b",
  ollamaEmbedModel: process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text",
  topK: Number(process.env.TOP_K || 6),
};

export function toFileUrl(path) {
  return `file:///${path.replace(/\\/g, "/")}`;
}

export function toPublicDocUrl(filePath) {
  if (!config.docsPublicBaseUrl) return null;

  const root = path.resolve(config.docsRoot);
  const absoluteFilePath = path.resolve(filePath);
  let relativePath = path.relative(root, absoluteFilePath).replace(/\\/g, "/");
  if (!relativePath || relativePath.startsWith("..")) return null;

  if (!relativePath.toLowerCase().endsWith(".md")) return null;
  relativePath = relativePath.slice(0, -3);

  if (relativePath.toLowerCase().endsWith("/readme")) {
    relativePath = relativePath.slice(0, -"/readme".length);
  } else if (relativePath.toLowerCase().endsWith("/index")) {
    relativePath = relativePath.slice(0, -"/index".length);
  }

  relativePath = relativePath.replace(/^\/+|\/+$/g, "");
  const baseUrl = config.docsPublicBaseUrl.replace(/\/+$/g, "");
  return relativePath ? `${baseUrl}/${relativePath}` : baseUrl;
}
