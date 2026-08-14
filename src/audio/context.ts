// Shared (lazy) AudioContext + file decoding helpers.
let ctx: AudioContext | null = null;

export function getContext(): AudioContext {
  if (!ctx) {
    ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  }
  return ctx;
}

export async function ensureRunning(): Promise<AudioContext> {
  const c = getContext();
  if (c.state === "suspended") {
    try {
      await c.resume();
    } catch {
      /* ignore */
    }
  }
  return c;
}

export async function decodeFile(file: File | Blob): Promise<AudioBuffer> {
  const c = await ensureRunning();
  const arrayBuffer = await file.arrayBuffer();
  return await c.decodeAudioData(arrayBuffer);
}
