/**
 * Client-side Requirement Document Parser & Improviser
 * Supports .txt, .md, .csv, .json, .html, .rtf, .docx, and text-based .pdf files
 * completely offline in the browser with zero external servers.
 */

export interface ParsedRequirementDoc {
  fileName: string;
  fileType: string;
  extractedText: string;
  improvisedBrief: string;
  lineCount: number;
  sizeBytes: number;
}

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

async function readFileAsBuffer(file: File): Promise<ArrayBuffer> {
  if (typeof file.arrayBuffer === 'function') {
    return file.arrayBuffer();
  }
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error || new Error('Failed to read file bytes.'));
    reader.readAsArrayBuffer(file);
  });
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === 'function') {
    return file.text();
  }
  const buf = await readFileAsBuffer(file);
  return new TextDecoder('utf-8').decode(buf);
}

async function inflateStream(bytes: Uint8Array, format: 'deflate-raw' | 'deflate'): Promise<Uint8Array | null> {
  const Decomp = (
    globalThis as unknown as {
      DecompressionStream?: new (fmt: string) => TransformStream<Uint8Array, Uint8Array>;
    }
  ).DecompressionStream;
  if (!Decomp || typeof ReadableStream === 'undefined') return null;

  try {
    const readable = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes);
        controller.close();
      }
    });
    const stream = readable.pipeThrough(
      new Decomp(format) as unknown as ReadableWritablePair<Uint8Array, Uint8Array>
    );
    const reader = stream.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.length;
      }
    }
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.length;
    }
    return merged;
  } catch {
    return null;
  }
}

/**
 * Reads `word/document.xml` from a standard .docx ZIP archive using Central Directory offsets.
 */
async function extractTextFromDocx(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8', { fatal: false });

  // Locate End of Central Directory signature 0x06054b50 from tail
  let eocdOffset = -1;
  const searchStart = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= searchStart; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }

  let xmlBytes: Uint8Array | null = null;

  if (eocdOffset >= 0) {
    const cdOffset = view.getUint32(eocdOffset + 16, true);
    const totalEntries = view.getUint16(eocdOffset + 10, true);
    let ptr = cdOffset;

    for (let idx = 0; idx < totalEntries && ptr + 46 <= bytes.length; idx++) {
      if (view.getUint32(ptr, true) !== 0x02014b50) break;
      const compression = view.getUint16(ptr + 10, true);
      const compressedSize = view.getUint32(ptr + 20, true);
      const nameLen = view.getUint16(ptr + 28, true);
      const extraLen = view.getUint16(ptr + 30, true);
      const commentLen = view.getUint16(ptr + 32, true);
      const localHeaderOffset = view.getUint32(ptr + 42, true);

      const entryName = decoder.decode(bytes.subarray(ptr + 46, ptr + 46 + nameLen));
      ptr += 46 + nameLen + extraLen + commentLen;

      if (entryName === 'word/document.xml' && localHeaderOffset + 30 <= bytes.length) {
        const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
        const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
        const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
        const payload = bytes.subarray(dataStart, Math.min(bytes.length, dataStart + compressedSize));

        if (compression === 0) {
          xmlBytes = payload;
        } else if (compression === 8) {
          xmlBytes = await inflateStream(payload, 'deflate-raw');
        }
        break;
      }
    }
  }

  if (!xmlBytes) {
    // Fallback for plain XML or store-mode blobs pasted with .docx extension
    const fallback = decoder.decode(bytes);
    if (fallback.includes('<w:t')) {
      xmlBytes = bytes;
    } else {
      throw new Error('Could not read text inside Word (.docx) archive.');
    }
  }

  const xml = decoder.decode(xmlBytes);
  const withBreaks = xml
    .replace(/<\/w:p>/g, '\n')
    .replace(/<\/w:tr>/g, '\n')
    .replace(/<w:tab\/>/g, ' ')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<\/w:tc>/g, ' | ');

  const stripped = decodeXmlEntities(withBreaks.replace(/<[^>]+>/g, ''));
  return stripped
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
}

/**
 * Extracts readable text literals from PDF uncompressed/FlateDecode streams.
 */
async function extractTextFromPdf(buffer: ArrayBuffer): Promise<string> {
  const bytes = new Uint8Array(buffer);
  const latin1 = new TextDecoder('latin1').decode(bytes);
  const chunks: string[] = [];

  const extractPdfStringOps = (source: string) => {
    const btMatches = source.matchAll(/BT([\s\S]*?)ET/g);
    for (const block of btMatches) {
      const inner = block[1];
      const literals = inner.matchAll(/\(([^()]*)\)/g);
      const lineParts: string[] = [];
      for (const lit of literals) {
        const cleaned = lit[1]
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, '')
          .replace(/\\t/g, ' ')
          .replace(/\\\(/g, '(')
          .replace(/\\\)/g, ')')
          .replace(/\\\\/g, '\\');
        if (cleaned.trim()) lineParts.push(cleaned);
      }
      if (lineParts.length > 0) chunks.push(lineParts.join(' '));
    }
  };

  extractPdfStringOps(latin1);

  // Also attempt inflating binary FlateDecode streams if present
  let cursor = 0;
  while (cursor < latin1.length && chunks.length < 400) {
    const streamIdx = latin1.indexOf('stream', cursor);
    if (streamIdx === -1) break;
    let start = streamIdx + 6;
    if (latin1[start] === '\r') start += 1;
    if (latin1[start] === '\n') start += 1;
    const endIdx = latin1.indexOf('endstream', start);
    if (endIdx === -1) break;

    const slice = bytes.subarray(start, endIdx);
    const inflated = await inflateStream(slice, 'deflate');
    if (inflated) {
      extractPdfStringOps(new TextDecoder('latin1').decode(inflated));
    }
    cursor = endIdx + 9;
  }

  const combined = chunks
    .join('\n')
    .replace(/\r?\n{2,}/g, '\n')
    .trim();
  if (!combined || combined.length < 12) {
    throw new Error(
      'This PDF appears to be scanned or image-based. Upload a screenshot via Screen Image or paste the requirement summary.'
    );
  }
  return combined;
}

function cleanMarkupOrRtf(raw: string, ext: string): string {
  if (ext === 'html' || ext === 'htm') {
    return decodeXmlEntities(
      raw
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<\/(p|div|li|h[1-6]|tr)>/gi, '\n')
        .replace(/<[^>]+>/g, ' ')
    )
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+/g, ' ').trim())
      .filter(Boolean)
      .join('\n');
  }

  if (ext === 'rtf') {
    return raw
      .replace(/\\par[d]?/g, '\n')
      .replace(/\\'[0-9a-fA-F]{2}/g, '')
      .replace(/\\[a-zA-Z]+-?\d* ?/g, '')
      .replace(/[{}]/g, '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .join('\n');
  }

  return raw.trim();
}

/**
 * Turns raw extracted text from any requirement document into an improvised,
 * cleanly structured business brief ready for human-style BRD & screen synthesis.
 */
export function improviseNotesFromDocument(fileName: string, rawText: string): string {
  const cleanTitle = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/^[-*•\d.)]+\s*/, '').trim())
    .filter((l) => l.length >= 4)
    .slice(0, 45);

  if (lines.length === 0) {
    return `Title: ${cleanTitle || 'Uploaded Requirement'}\n- Deliver clear, non-technical process flow with automated checks, team approvals, real examples, and error handling.`;
  }

  const hasExplicitTitle = lines[0].length <= 80 && !/[.!?]$/.test(lines[0]);
  const titleLine = hasExplicitTitle ? lines[0] : cleanTitle;
  const bodyLines = (hasExplicitTitle ? lines.slice(1) : lines).slice(0, 22);

  return [
    `Title: ${titleLine}`,
    ...bodyLines.map((line) => (line.startsWith('-') ? line : `- ${line}`))
  ].join('\n');
}

export async function parseRequirementDocument(file: File): Promise<ParsedRequirementDoc> {
  const ext = (file.name.split('.').pop() || 'txt').toLowerCase();
  let extractedText = '';

  if (ext === 'docx') {
    const buf = await readFileAsBuffer(file);
    extractedText = await extractTextFromDocx(buf);
  } else if (ext === 'pdf') {
    const buf = await readFileAsBuffer(file);
    extractedText = await extractTextFromPdf(buf);
  } else {
    const text = await readFileAsText(file);
    extractedText = cleanMarkupOrRtf(text, ext);
  }

  const improvisedBrief = improviseNotesFromDocument(file.name, extractedText);
  const lineCount = extractedText.split(/\r?\n/).filter((l) => l.trim().length > 0).length;

  return {
    fileName: file.name,
    fileType: ext.toUpperCase(),
    extractedText,
    improvisedBrief,
    lineCount,
    sizeBytes: file.size
  };
}
