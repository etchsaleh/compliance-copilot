export type TextChunk = {
  id: string;
  text: string;
};

/**
 * Simple, deterministic text chunking for RAG.
 * Uses sentence-like splitting and fixed-size windows; can be improved later without changing callers.
 */
export function chunkText(input: string, opts?: { maxChars?: number }): TextChunk[] {
  const maxChars = opts?.maxChars ?? 800;
  const normalized = input.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const sentences = normalized.split(/(?<=[.!?])\s+/);
  const chunks: TextChunk[] = [];
  let buffer = "";
  let chunkIndex = 0;

  const pushChunk = () => {
    const trimmed = buffer.trim();
    if (!trimmed) return;
    chunks.push({
      id: `chunk-${chunkIndex++}`,
      text: trimmed
    });
    buffer = "";
  };

  for (const sentence of sentences) {
    if ((buffer + " " + sentence).length > maxChars) {
      pushChunk();
    }
    buffer = buffer ? `${buffer} ${sentence}` : sentence;
  }
  pushChunk();

  return chunks;
}

