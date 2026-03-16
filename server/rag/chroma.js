import { ChromaClient } from "chromadb";
import { config } from "../config.js";

const client = new ChromaClient({ path: config.chromaUrl });

export async function getCollection() {
  return client.getOrCreateCollection({
    name: config.chromaCollection,
    metadata: { purpose: "AgentUI strict RAG" },
  });
}

export async function healthCheckChroma() {
  try {
    await client.heartbeat();
    return true;
  } catch {
    return false;
  }
}
