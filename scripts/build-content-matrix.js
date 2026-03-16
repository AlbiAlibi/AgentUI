import fs from "node:fs/promises";
import path from "node:path";
import { glob } from "glob";
import { config } from "../server/config.js";

function normalizePath(value) {
  return value.replace(/\\/g, "/");
}

function extractTitle(markdown) {
  const frontmatterMatch = markdown.match(/^---\n([\s\S]*?)\n---/);
  if (frontmatterMatch) {
    const titleMatch = frontmatterMatch[1].match(/^title:\s*(.+)$/im);
    if (titleMatch?.[1]) {
      return titleMatch[1].trim().replace(/^["']|["']$/g, "");
    }
  }

  const headingMatch = markdown.match(/^#\s+(.+)$/m);
  if (headingMatch?.[1]) return headingMatch[1].trim();
  return "Untitled";
}

async function readMarkdownFiles(rootDir) {
  const pattern = normalizePath(path.join(rootDir, "**/*.md"));
  return glob(pattern, {
    nodir: true,
    ignore: ["**/node_modules/**", "**/.git/**"],
  });
}

function toMatrixRow(index, rootDir, filePath, title) {
  const relative = normalizePath(path.relative(rootDir, filePath));
  const parts = relative.split("/");
  const section = parts.length > 1 ? parts.slice(0, -1).join(" / ") : "(root)";
  const fileName = parts.at(-1) || relative;
  const sourceUri = `file:///${normalizePath(filePath)}`;

  return `| ${index} | ${section} | ${fileName} | ${title.replace(/\|/g, "\\|")} | ${sourceUri} |`;
}

async function buildMatrix() {
  const rootDir = path.resolve(config.docsRoot);
  const files = await readMarkdownFiles(rootDir);
  files.sort((a, b) => a.localeCompare(b));

  const rows = [];
  for (let i = 0; i < files.length; i += 1) {
    const filePath = files[i];
    const content = await fs.readFile(filePath, "utf8");
    const title = extractTitle(content);
    rows.push(toMatrixRow(i + 1, rootDir, filePath, title));
  }

  const output = [
    "# ELN Content Matrix",
    "",
    `Generated from: \`${normalizePath(rootDir)}\``,
    `Files indexed: ${files.length}`,
    "",
    "| # | Section | File | Title | Source |",
    "|---:|---|---|---|---|",
    ...rows,
    "",
  ].join("\n");

  const outPath = path.resolve("Doc", "ELN_Content_Matrix.md");
  await fs.writeFile(outPath, output, "utf8");
  console.log(`Matrix written: ${outPath}`);
}

buildMatrix().catch((error) => {
  console.error(error);
  process.exit(1);
});
