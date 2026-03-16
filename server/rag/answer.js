import { chatWithContext } from "../services/ollama.js";

const MAX_ACCEPTED_DISTANCE = 1.2;

function formatEvidence(chunks) {
  return chunks
    .map((chunk, i) => {
      const sourcePath = chunk.metadata?.sourcePath || "unknown-source";
      const sourceUri = chunk.metadata?.sourceUri || sourcePath;
      const chunkId = chunk.metadata?.chunkId || `chunk-${i + 1}`;
      return [
        `SOURCE: ${sourcePath}`,
        `URI: ${sourceUri}`,
        `CHUNK_ID: ${chunkId}`,
        `CONTENT:`,
        chunk.content,
      ].join("\n");
    })
    .join("\n\n---\n\n");
}

function normalizeCitations(chunks) {
  const map = new Map();
  for (const chunk of chunks) {
    const sourcePath = chunk.metadata?.sourcePath;
    const sourceUri = chunk.metadata?.sourceUri || sourcePath;
    if (!sourcePath || map.has(sourcePath)) continue;
    map.set(sourcePath, { sourcePath, sourceUri });
  }
  return [...map.values()];
}

export async function buildStrictAnswer(userMessage, chunks) {
  const eligible = chunks.filter(
    (chunk) => typeof chunk.distance !== "number" || chunk.distance <= MAX_ACCEPTED_DISTANCE,
  );

  if (eligible.length === 0) {
    return {
      answer:
        "I cannot answer from the indexed project documentation only. Please rephrase or ingest more relevant docs.",
      citations: [],
      chunksUsed: 0,
      refused: true,
    };
  }

  const citations = normalizeCitations(eligible);
  const evidence = formatEvidence(eligible);

  const systemPrompt = [
    "You are AgentUI strict documentation assistant.",
    "Rules:",
    "1) Use only the provided EVIDENCE.",
    "2) If evidence is insufficient, refuse.",
    "3) Do not use external knowledge.",
    "4) Keep answer concise and factual.",
    "5) End with a 'Citations:' section using provided URI values only.",
  ].join("\n");

  const userPrompt = [
    `Question: ${userMessage}`,
    "",
    "EVIDENCE:",
    evidence,
  ].join("\n");

  const answerText = await chatWithContext([
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ]);

  const citationLines = citations.map((c) => `- ${c.sourceUri}`).join("\n");
  const answerWithCitations = `${answerText.trim()}\n\nCitations:\n${citationLines}`;

  return {
    answer: answerWithCitations,
    citations,
    chunksUsed: eligible.length,
    refused: false,
  };
}
