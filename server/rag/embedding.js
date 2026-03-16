import { embedText } from "../services/ollama.js";

export async function embedQuery(text) {
  return embedText(text);
}
