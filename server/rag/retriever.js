import { config } from "../config.js";
import { getCollection } from "./chroma.js";
import { embedQuery } from "./embedding.js";

export async function retrieveContext(query) {
  const collection = await getCollection();
  const totalIndexed = await collection.count();
  if (!totalIndexed) {
    throw new Error(
      "No documentation is indexed in ChromaDB. Run 'npm run ingest' to index markdown files first.",
    );
  }

  const queryEmbedding = await embedQuery(query);
  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: config.topK,
    include: ["documents", "metadatas", "distances"],
  });

  const docs = results.documents?.[0] || [];
  const metadatas = results.metadatas?.[0] || [];
  const distances = results.distances?.[0] || [];

  // Fallback for cases where vector query returns empty despite a non-empty index.
  // This keeps strict-RAG grounded in indexed docs instead of immediately refusing.
  if (docs.length === 0) {
    const sample = await collection.get({
      limit: config.topK,
      include: ["documents", "metadatas"],
    });

    const fallbackDocs = sample.documents || [];
    const fallbackMetadatas = sample.metadatas || [];

    return fallbackDocs.map((content, index) => ({
      content,
      metadata: fallbackMetadatas[index] || {},
      distance: null,
    }));
  }

  return docs.map((content, index) => ({
    content,
    metadata: metadatas[index] || {},
    distance: typeof distances[index] === "number" ? distances[index] : null,
  }));
}
