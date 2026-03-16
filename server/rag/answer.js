import { chatWithContext } from "../services/ollama.js";

const MAX_ACCEPTED_DISTANCE = 1.2;
const MAX_FALLBACK_CHUNKS = 3;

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
    const sourceUri =
      chunk.metadata?.sourceViewerUri ||
      chunk.metadata?.sourceWebUri ||
      chunk.metadata?.sourceUri ||
      sourcePath;
    const sourceLabel =
      chunk.metadata?.sourceTitle || chunk.metadata?.sourceRelativePath || sourcePath || "source";
    if (!sourcePath || map.has(sourcePath)) continue;
    map.set(sourcePath, { sourcePath, sourceUri, sourceLabel });
  }
  return [...map.values()];
}

function stripExistingCitations(answerText) {
  return answerText.replace(/\n+\s*Citations:\s*[\s\S]*$/i, "").trim();
}

export async function buildStrictAnswer(userMessage, chunks) {
  let eligible = chunks.filter(
    (chunk) => typeof chunk.distance !== "number" || chunk.distance <= MAX_ACCEPTED_DISTANCE,
  );

  // Some embedding/model combinations can produce consistently higher distance values.
  // If retrieval returned chunks but all were filtered out, keep the closest few so strict
  // answering still relies only on indexed evidence instead of always refusing.
  if (eligible.length === 0 && chunks.length > 0) {
    eligible = [...chunks]
      .sort((a, b) => {
        const aDistance = typeof a.distance === "number" ? a.distance : Number.POSITIVE_INFINITY;
        const bDistance = typeof b.distance === "number" ? b.distance : Number.POSITIVE_INFINITY;
        return aDistance - bDistance;
      })
      .slice(0, MAX_FALLBACK_CHUNKS);
  }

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
    "5) Do not add a citations section in your answer.",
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

  const cleanedAnswerText = stripExistingCitations(answerText);
  return {
    answer: cleanedAnswerText,
    citations,
    chunksUsed: eligible.length,
    refused: false,
  };
}
