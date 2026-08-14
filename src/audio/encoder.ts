import lamejs from "lamejs";
import { slugify } from "../lib/utils";

export type OutputFormat = "mp3" | "wav";

export const FORMATS: { id: OutputFormat; label: string; hint: string }[] = [
  { id: "mp3", label: "MP3", hint: "Compressed · small files" },
  { id: "wav", label: "WAV", hint: "Lossless · best quality" },
];

export const MP3_BITRATES = [128, 192, 256, 320];

function floatTo16(input: Float32Array): Int16Array {
  const out = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
}

export function encodeWav(buffer: AudioBuffer): Blob {
  const numCh = Math.min(2, buffer.numberOfChannels);
  const sr = buffer.sampleRate;
  const len = buffer.length;
  const blockAlign = numCh * 2;
  const dataSize = len * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  const channels: Int16Array[] = [];
  for (let c = 0; c < numCh; c++) channels.push(floatTo16(buffer.getChannelData(c)));
  let offset = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      view.setInt16(offset, channels[c][i], true);
      offset += 2;
    }
  }
  return new Blob([ab], { type: "audio/wav" });
}

type Mp3EncoderLike = {
  encodeBuffer(left: Int16Array, right?: Int16Array): Int8Array;
  flush(): Int8Array;
};

function encodeBlock(
  encoder: Mp3EncoderLike,
  left: Int16Array,
  right: Int16Array | null,
  start: number,
  block: number
): Int8Array {
  const l = left.subarray(start, start + block);
  if (l.length < block) {
    const lp = new Int16Array(block);
    lp.set(l);
    if (right) {
      const rp = new Int16Array(block);
      rp.set(right.subarray(start, start + block));
      return encoder.encodeBuffer(lp, rp);
    }
    return encoder.encodeBuffer(lp);
  }
  if (right) {
    const r = right.subarray(start, start + block);
    return encoder.encodeBuffer(l, r);
  }
  return encoder.encodeBuffer(l);
}

export function encodeMp3(buffer: AudioBuffer, kbps: number): Blob {
  const numCh = Math.min(2, buffer.numberOfChannels);
  const sr = 44100; // processed output is always 44.1kHz
  const encoder = new lamejs.Mp3Encoder(numCh, sr, kbps);
  const left = floatTo16(buffer.getChannelData(0));
  const right = numCh > 1 ? floatTo16(buffer.getChannelData(1)) : null;
  const block = 1152;
  const chunks: Int8Array[] = [];
  for (let i = 0; i < left.length; i += block) {
    const encoded = encodeBlock(encoder, left, right, i, block);
    if (encoded.length > 0) chunks.push(encoded);
  }
  const end = encoder.flush();
  if (end.length > 0) chunks.push(end);
  return new Blob(chunks as BlobPart[], { type: "audio/mpeg" });
}

export function encodeAudio(buffer: AudioBuffer, format: OutputFormat, bitrate: number): Blob {
  if (format === "wav") return encodeWav(buffer);
  return encodeMp3(buffer, bitrate);
}

export function buildFilename(originalName: string, effectSlug: string, format: OutputFormat): string {
  return `${slugify(originalName)}-${effectSlug}.${format}`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function copyBlobLink(blob: Blob): Promise<void> {
  const url = URL.createObjectURL(blob);
  try {
    await navigator.clipboard.writeText(url);
  } finally {
    // keep url alive a while for pasting
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
