export type ExtractedFileMetadata = {
  originalFilename: string;
  mimeType: string;
  fileSize: number;
  extension: string | null;
  image?: { width?: number; height?: number };
  video?: { durationSeconds?: number; resolution?: string };
  audio?: { durationSeconds?: number };
  pdf?: { pageCount?: number };
};

export function extractFileMetadata(file: {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
  size: number;
}): ExtractedFileMetadata {
  const base: ExtractedFileMetadata = {
    originalFilename: file.originalname,
    mimeType: file.mimetype,
    fileSize: file.size || file.buffer.length,
    extension: file.originalname.includes(".") ? file.originalname.split(".").pop()?.toLowerCase() ?? null : null
  };

  if (file.mimetype === "image/png") return { ...base, image: readPngDimensions(file.buffer) };
  if (file.mimetype === "image/jpeg") return { ...base, image: readJpegDimensions(file.buffer) };
  if (file.mimetype === "application/pdf") return { ...base, pdf: { pageCount: readPdfPageCount(file.buffer) } };
  if (file.mimetype === "audio/wav" || file.mimetype === "audio/x-wav") return { ...base, audio: readWavDuration(file.buffer) };
  if (file.mimetype.startsWith("video/")) return { ...base, video: readMp4Metadata(file.buffer) };
  if (file.mimetype === "audio/mpeg" || file.mimetype === "audio/mp3") return { ...base, audio: readMp3Duration(file.buffer) };

  return base;
}

function readPngDimensions(buffer: Buffer) {
  if (buffer.length < 24) return {};
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function readJpegDimensions(buffer: Buffer) {
  let offset = 2;
  while (offset < buffer.length) {
    if (buffer[offset] !== 0xff) break;
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xc3 && offset + 8 < buffer.length) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return {};
}

function readPdfPageCount(buffer: Buffer) {
  const text = buffer.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page\b/g);
  return matches?.length ?? 0;
}

function readWavDuration(buffer: Buffer) {
  if (buffer.length < 44) return {};
  const byteRate = buffer.readUInt32LE(28);
  const dataIndex = buffer.indexOf("data");
  const dataSize = dataIndex >= 0 && dataIndex + 8 <= buffer.length ? buffer.readUInt32LE(dataIndex + 4) : buffer.length - 44;
  return byteRate ? { durationSeconds: Number((dataSize / byteRate).toFixed(2)) } : {};
}

function readMp3Duration(buffer: Buffer) {
  const bitrateKbps = 128;
  return { durationSeconds: Number(((buffer.length * 8) / (bitrateKbps * 1000)).toFixed(2)) };
}

function readMp4Metadata(buffer: Buffer) {
  const durationSeconds = readMp4Duration(buffer);
  return durationSeconds ? { durationSeconds } : {};
}

function readMp4Duration(buffer: Buffer) {
  const mvhd = buffer.indexOf("mvhd");
  if (mvhd < 0 || mvhd + 24 >= buffer.length) return undefined;
  const version = buffer[mvhd + 4];
  if (version === 0) {
    const timescale = buffer.readUInt32BE(mvhd + 16);
    const duration = buffer.readUInt32BE(mvhd + 20);
    return timescale ? Number((duration / timescale).toFixed(2)) : undefined;
  }
  if (mvhd + 36 < buffer.length) {
    const timescale = buffer.readUInt32BE(mvhd + 24);
    const high = buffer.readUInt32BE(mvhd + 28);
    const low = buffer.readUInt32BE(mvhd + 32);
    const duration = high * 2 ** 32 + low;
    return timescale ? Number((duration / timescale).toFixed(2)) : undefined;
  }
  return undefined;
}
