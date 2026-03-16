import fs from "node:fs/promises";
import path from "node:path";
import { glob } from "glob";
import { config, toFileUrl, toPublicDocUrl } from "../server/config.js";
import { getCollection } from "../server/rag/chroma.js";
import { embedText } from "../server/services/ollama.js";

const CHUNK_SIZE = 1200;
const CHUNK_OVERLAP = 120;

function splitIntoChunks(text) {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  const chunks = [];
  let index = 0;

  while (index < normalized.length) {
    const end = Math.min(index + CHUNK_SIZE, normalized.length);
    const slice = normalized.slice(index, end).trim();
    if (slice) chunks.push(slice);
    if (end === normalized.length) break;
    index = end - CHUNK_OVERLAP;
  }

  return chunks;
}

function extractTitle(markdown, filePath) {
  const frontmatterMatch = markdown.match(/^---\n([\s\S]*?)\n---/);
  if (frontmatterMatch) {
    const titleMatch = frontmatterMatch[1].match(/^title:\s*(.+)$/im);
    if (titleMatch?.[1]) {
      return titleMatch[1].trim().replace(/^["']|["']$/g, "");
    }
  }

  const headingMatch = markdown.match(/^#\s+(.+)$/m);
  if (headingMatch?.[1]) return headingMatch[1].trim();
  return path.basename(filePath).replace(/\.md$/i, "");
}

async function readMarkdownFiles(rootDir) {
  const pattern = path.join(rootDir, "**/*.md").replace(/\\/g, "/");
  return glob(pattern, {
    nodir: true,
    ignore: ["**/node_modules/**", "**/.git/**"],
  });
}

async function ingest() {
  const files = await readMarkdownFiles(config.docsRoot);
  const collection = await getCollection();

  let totalChunks = 0;
  for (const filePath of files) {
    const source = await fs.readFile(filePath, "utf8");
    const title = extractTitle(source, filePath);
    const chunks = splitIntoChunks(source);
    const sourceRelativePath = path.relative(config.docsRoot, filePath).replace(/\\/g, "/");
    const sourceWebUri = toPublicDocUrl(filePath);
    const sourceViewerUri = `/viewer?path=${encodeURIComponent(sourceRelativePath)}`;

    if (chunks.length === 0) continue;

    const ids = [];
    const docs = [];
    const metadatas = [];
    const embeddings = [];

    for (let i = 0; i < chunks.length; i += 1) {
      const chunk = chunks[i];
      const id = `${filePath}::${i}`;
      ids.push(id);
      docs.push(chunk);
      metadatas.push({
        sourcePath: filePath,
        sourceUri: toFileUrl(filePath),
        sourceViewerUri,
        sourceWebUri: sourceWebUri || "",
        sourceRelativePath,
        sourceTitle: title,
        chunkId: String(i),
      });
      embeddings.push(await embedText(chunk));
    }

    await collection.upsert({
      ids,
      documents: docs,
      metadatas,
      embeddings,
    });
    totalChunks += chunks.length;
    console.log(`Ingested ${chunks.length} chunks from ${filePath}`);
  }

  console.log(`Done. Files: ${files.length}, chunks: ${totalChunks}`);
}

ingest().catch((error) => {
  console.error(error);
  process.exit(1);
});
