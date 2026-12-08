import { CompressionReport } from '../types/brd';

export const LLP1_MAGIC = [0x4c, 0x4c, 0x50, 0x31] as const; // "LLP1"
export const LLP1_VERSION = 1;
export const LLP1_HEADER_SIZE = 55;
export const ALGO_STORE = 0;
export const ALGO_GZIP = 1;

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ bytes[i]) & 0xff];
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().replace(/^(\\x|0x)/i, '');
  if (clean.length % 2 !== 0) {
    throw new Error('Invalid hex payload length.');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    const byte = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(byte)) {
      throw new Error('Invalid bytea hex character.');
    }
    out[i] = byte;
  }
  return out;
}

export function bytesToByteaHex(bytes: Uint8Array): string {
  return `\\x${bytesToHex(bytes)}`;
}

export function byteaHexToBytes(bytea: string): Uint8Array {
  return hexToBytes(bytea);
}

async function computeSha256(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer);
    return new Uint8Array(digest);
  }
  // Fallback deterministic 32-byte digest when subtle crypto is unavailable
  const fallback = new Uint8Array(32);
  const crcA = computeCrc32(bytes);
  const crcB = computeCrc32(bytes.slice().reverse());
  const view = new DataView(fallback.buffer);
  view.setUint32(0, crcA, false);
  view.setUint32(4, crcB, false);
  view.setUint32(8, bytes.length >>> 0, false);
  return fallback;
}

async function transformStreamBytes(
  bytes: Uint8Array,
  stream: CompressionStream | DecompressionStream
): Promise<Uint8Array> {
  const reader = stream.readable.getReader();
  const writer = stream.writable.getWriter();

  const readPromise = (async () => {
    const chunks: Uint8Array[] = [];
    let total = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.byteLength;
      }
    }
    const out = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      out.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return out;
  })();

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  await Promise.all([readPromise, writer.write(copy).then(() => writer.close())]);
  return readPromise;
}

async function gzipBytes(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    return await transformStreamBytes(bytes, new CompressionStream('gzip'));
  } catch {
    return null;
  }
}

async function gunzipBytes(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser DecompressionStream is unavailable to unpack gzip payload.');
  }
  return transformStreamBytes(bytes, new DecompressionStream('gzip'));
}

function packLlp1Header(
  algorithmId: number,
  originalLength: number,
  sha256: Uint8Array
): Uint8Array {
  const header = new Uint8Array(LLP1_HEADER_SIZE);
  header.set(LLP1_MAGIC, 0);
  header[4] = LLP1_VERSION;
  header[5] = algorithmId;
  header[6] = 0; // flags

  const view = new DataView(header.buffer);
  view.setUint32(7, 0, false); // dictionaryId
  view.setBigUint64(11, BigInt(originalLength), false);
  header.set(sha256.subarray(0, 32), 19);

  const headerCrc = computeCrc32(header.subarray(0, 51));
  view.setUint32(51, headerCrc, false);
  return header;
}

export function inspectLlp1Container(container: Uint8Array): {
  magic: string;
  version: number;
  algorithmId: number;
  algorithmName: string;
  originalLength: number;
  sha256Hex: string;
  crc32: number;
} {
  if (container.length < LLP1_HEADER_SIZE) {
    throw new Error(`Truncated LLP1 container (${container.length} bytes).`);
  }
  for (let i = 0; i < 4; i++) {
    if (container[i] !== LLP1_MAGIC[i]) {
      throw new Error('Invalid Master_Compressor magic header (expected LLP1).');
    }
  }
  const view = new DataView(container.buffer, container.byteOffset, container.byteLength);
  const expectedCrc = view.getUint32(51, false);
  const actualCrc = computeCrc32(container.subarray(0, 51));
  if (expectedCrc !== actualCrc) {
    throw new Error('Master_Compressor header CRC32 checksum mismatch.');
  }
  const version = container[4];
  if (version !== LLP1_VERSION) {
    throw new Error(`Unsupported LLP1 container version: ${version}.`);
  }
  const algorithmId = container[5];
  const originalLength = Number(view.getBigUint64(11, false));
  const sha256Hex = bytesToHex(container.subarray(19, 51));
  return {
    magic: 'LLP1',
    version,
    algorithmId,
    algorithmName: algorithmId === ALGO_GZIP ? 'gzip' : algorithmId === ALGO_STORE ? 'store' : `algo-${algorithmId}`,
    originalLength,
    sha256Hex,
    crc32: expectedCrc
  };
}

export async function compressTextLlp1(text: string): Promise<{
  container: Uint8Array;
  report: CompressionReport;
}> {
  const rawBytes = new TextEncoder().encode(text);
  const sha256 = await computeSha256(rawBytes);
  const sha256Hex = bytesToHex(sha256);

  let algorithmId = ALGO_STORE;
  let payload: Uint8Array = rawBytes;

  const compressed = await gzipBytes(rawBytes);
  if (compressed && compressed.length < rawBytes.length) {
    // Self-verify roundtrip before committing (Master_Compressor lossless guarantee)
    try {
      const roundtrip = await gunzipBytes(compressed);
      const roundtripSha = bytesToHex(await computeSha256(roundtrip));
      if (roundtrip.length === rawBytes.length && roundtripSha === sha256Hex) {
        algorithmId = ALGO_GZIP;
        payload = compressed;
      }
    } catch {
      algorithmId = ALGO_STORE;
      payload = rawBytes;
    }
  }

  const header = packLlp1Header(algorithmId, rawBytes.length, sha256);
  const container = new Uint8Array(header.length + payload.length);
  container.set(header, 0);
  container.set(payload, header.length);

  const savingsPct =
    rawBytes.length > 0
      ? Number(Math.max(0, ((rawBytes.length - container.length) / rawBytes.length) * 100).toFixed(1))
      : 0;

  return {
    container,
    report: {
      algorithmId,
      algorithmName: algorithmId === ALGO_GZIP ? 'gzip' : 'store',
      originalBytes: rawBytes.length,
      compressedBytes: container.length,
      savingsPct,
      sha256Hex,
      verified: true
    }
  };
}

export async function decompressTextLlp1(container: Uint8Array): Promise<string> {
  const header = inspectLlp1Container(container);
  const payload = container.subarray(LLP1_HEADER_SIZE);

  let restored: Uint8Array;
  if (header.algorithmId === ALGO_STORE) {
    restored = payload;
  } else if (header.algorithmId === ALGO_GZIP) {
    restored = await gunzipBytes(payload);
  } else {
    throw new Error(`Unsupported LLP1 algorithm ID: ${header.algorithmId}`);
  }

  if (restored.length !== header.originalLength) {
    throw new Error(
      `Length mismatch after decompression: expected ${header.originalLength}, got ${restored.length}.`
    );
  }

  const actualSha = bytesToHex(await computeSha256(restored));
  if (actualSha !== header.sha256Hex) {
    throw new Error('SHA-256 integrity verification failed during decompression.');
  }

  return new TextDecoder().decode(restored);
}

export async function compressJsonLlp1<T>(value: T): Promise<{
  container: Uint8Array;
  byteaHex: string;
  report: CompressionReport;
}> {
  const { container, report } = await compressTextLlp1(JSON.stringify(value));
  return {
    container,
    byteaHex: bytesToByteaHex(container),
    report
  };
}

export async function decompressJsonLlp1<T>(input: Uint8Array | string): Promise<T> {
  const container = typeof input === 'string' ? byteaHexToBytes(input) : input;
  const jsonStr = await decompressTextLlp1(container);
  return JSON.parse(jsonStr) as T;
}

export interface CompressedImageResult {
  bytes: Uint8Array;
  dataUrl: string;
  mimeType: string;
  originalBytes: number;
  compressedBytes: number;
  savingsPct: number;
  width?: number;
  height?: number;
  sha256: string;
}

async function readBlobAsUint8Array(blob: Blob): Promise<Uint8Array> {
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }
  return new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(new Error('Failed to read file bytes.'));
    reader.readAsArrayBuffer(blob);
  });
}

export async function compressRequirementImage(
  file: File,
  maxDimension = 1280,
  quality = 0.76
): Promise<CompressedImageResult> {
  const originalBuffer = await readBlobAsUint8Array(file);
  const originalBytes = originalBuffer.length;

  const fallbackDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read uploaded image.'));
    reader.readAsDataURL(file);
  });

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    const sha = bytesToHex(await computeSha256(originalBuffer));
    return {
      bytes: originalBuffer,
      dataUrl: fallbackDataUrl,
      mimeType: file.type || 'image/png',
      originalBytes,
      compressedBytes: originalBytes,
      savingsPct: 0,
      sha256: sha
    };
  }

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      const timer = setTimeout(() => reject(new Error('Image decode timeout')), 350);
      el.onload = () => {
        clearTimeout(timer);
        resolve(el);
      };
      el.onerror = () => {
        clearTimeout(timer);
        reject(new Error('Image decode failed'));
      };
      el.src = fallbackDataUrl;
    });

    let width = img.naturalWidth || img.width || 800;
    let height = img.naturalHeight || img.height || 600;
    if (width > maxDimension || height > maxDimension) {
      if (width >= height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');
    ctx.drawImage(img, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((b) => resolve(b), 'image/webp', quality)
    );
    if (!blob) throw new Error('WebP encoding returned null');

    const compressedBytesArr = await readBlobAsUint8Array(blob);
    const useCompressed = compressedBytesArr.length < originalBytes;
    const finalBytes = useCompressed ? compressedBytesArr : originalBuffer;
    const finalDataUrl = useCompressed ? canvas.toDataURL('image/webp', quality) : fallbackDataUrl;
    const sha = bytesToHex(await computeSha256(finalBytes));
    const savingsPct =
      originalBytes > 0
        ? Number(Math.max(0, ((originalBytes - finalBytes.length) / originalBytes) * 100).toFixed(1))
        : 0;

    return {
      bytes: finalBytes,
      dataUrl: finalDataUrl,
      mimeType: useCompressed ? 'image/webp' : file.type || 'image/png',
      originalBytes,
      compressedBytes: finalBytes.length,
      savingsPct,
      width,
      height,
      sha256: sha
    };
  } catch {
    const sha = bytesToHex(await computeSha256(originalBuffer));
    return {
      bytes: originalBuffer,
      dataUrl: fallbackDataUrl,
      mimeType: file.type || 'image/png',
      originalBytes,
      compressedBytes: originalBytes,
      savingsPct: 0,
      sha256: sha
    };
  }
}
