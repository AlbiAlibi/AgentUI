import { config } from "../config.js";
import { getCollection } from "./chroma.js";
import { embedQuery } from "./embedding.js";

export async function retrieveContext(query) {
  const collection = await getCollection();
  const queryEmbedding = await embedQuery(query);
  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: config.topK,
    include: ["documents", "metadatas", "distances"],
  });

  const docs = results.documents?.[0] || [];
  const metadatas = results.metadatas?.[0] || [];
  const distances = results.distances?.[0] || [];

  return docs.map((content, index) => ({
    content,
    metadata: metadatas[index] || {},
    distance: typeof distances[index] === "number" ? distances[index] : null,
  }));
}
