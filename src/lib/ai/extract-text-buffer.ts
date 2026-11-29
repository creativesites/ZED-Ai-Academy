import zlib from "node:zlib";

const MAX_EXTRACTED_CHARS = 12_000;

function cleanWhitespace(text: string): string {
  return text
    .replace(/\u0000/g, " ")
    .replace(/[^\S\r\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_EXTRACTED_CHARS);
}

function decodePdfLiteralString(raw: string): string {
  return raw
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, " ")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\");
}

function extractTextFromPdfContentStream(streamText: string): string {
  const chunks: string[] = [];

  const tjMatches = streamText.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*(?:Tj|')/g);
  for (const m of tjMatches) {
    if (m[1]) chunks.push(decodePdfLiteralString(m[1]));
  }

  const tjArrayMatches = streamText.matchAll(/\[([\s\S]*?)\]\s*TJ/g);
  for (const arr of tjArrayMatches) {
    const inner = arr[1] || "";
    const parts: string[] = [];
    for (const strMatch of inner.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g)) {
      if (strMatch[1]) parts.push(decodePdfLiteralString(strMatch[1]));
    }
    if (parts.length > 0) chunks.push(parts.join(""));
  }

  return chunks.join(" ");
}

function extractTextFromPdfBuffer(buffer: Buffer): string {
  const rawLatin = buffer.toString("latin1");
  const pieces: string[] = [];

  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  let streamsInspected = 0;

  while ((match = streamRegex.exec(rawLatin)) !== null && streamsInspected < 120) {
    streamsInspected++;
    const streamBody = match[1];
    if (!streamBody) continue;
    const bodyBuf = Buffer.from(streamBody, "latin1");

    let decoded = "";
    try {
      decoded = zlib.inflateSync(bodyBuf).toString("latin1");
    } catch {
      decoded = streamBody;
    }

    if (decoded.includes("Tj") || decoded.includes("TJ")) {
      const text = extractTextFromPdfContentStream(decoded);
      if (text) pieces.push(text);
    }
  }

  if (pieces.length === 0) {
    const fallback = extractTextFromPdfContentStream(rawLatin);
    if (fallback) pieces.push(fallback);
  }

  return cleanWhitespace(pieces.join("\n"));
}

/**
 * Extracts readable plain text from uploaded classroom documents (TXT/MD/CSV/JSON/PDF)
 * using zero native dependencies.
 */
export function extractTextFromBuffer(
  buffer: Buffer,
  mimeType?: string | null,
  fileName?: string | null
): string {
  const lowerName = (fileName || "").toLowerCase();
  const lowerMime = (mimeType || "").toLowerCase();

  if (lowerMime.includes("pdf") || lowerName.endsWith(".pdf")) {
    return extractTextFromPdfBuffer(buffer);
  }

  const isTextLike =
    lowerMime.startsWith("text/") ||
    lowerMime.includes("json") ||
    lowerMime.includes("xml") ||
    lowerMime.includes("csv") ||
    /\.(txt|md|markdown|csv|json|ts|tsx|js|jsx|py|sql|yaml|yml)$/i.test(lowerName);

  if (!isTextLike) {
    return "";
  }

  return cleanWhitespace(buffer.toString("utf8"));
}
