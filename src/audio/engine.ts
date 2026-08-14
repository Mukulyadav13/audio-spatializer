// AudioSpatializer processing engine.
// Real DSP using OfflineAudioContext rendering + granular time-domain processing.
// Every render passes through a transparent brickwall limiter and is loudness-
// normalized so no effect clips and all outputs are consistent and clean.

type BuildFn = (ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode) => void;

const TARGET_RATE = 44100;

function toStereo(buffer: AudioBuffer): AudioBuffer {
  if (buffer.numberOfChannels >= 2) return buffer;
  const out = new AudioBuffer({
    length: buffer.length,
    numberOfChannels: 2,
    sampleRate: buffer.sampleRate,
  });
  const src = buffer.getChannelData(0);
  out.getChannelData(0).set(src);
  out.getChannelData(1).set(src);
  return out;
}

export type ProgressCallback = (ratio: number, phase: string) => void;

async function renderGraph(
  buffer: AudioBuffer,
  rate: number,
  build: BuildFn,
  onProgress?: ProgressCallback
): Promise<AudioBuffer> {
  const duration = buffer.duration / rate;
  const length = Math.max(1, Math.ceil(duration * TARGET_RATE));
  const ctx = new OfflineAudioContext(2, length, TARGET_RATE);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;

  // master bus -> limiter -> destination (protects against clipping)
  const bus = ctx.createGain();
  bus.gain.value = 1;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -1;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  bus.connect(limiter);
  limiter.connect(ctx.destination);

  build(ctx, src, bus);
  src.start(0);

  onProgress?.(0.25, "Rendering audio DSP...");

  // Progress ticker for smooth real-time progress & time remaining
  const startTime = performance.now();
  // Estimated rendering time based on audio duration (OfflineAudioContext is ~15x to 50x real-time)
  const estimatedRenderMs = Math.max(200, (duration * 1000) / 25);
  const timer = setInterval(() => {
    const elapsed = performance.now() - startTime;
    const currentRatio = Math.min(0.88, 0.25 + (elapsed / estimatedRenderMs) * 0.63);
    onProgress?.(currentRatio, "Rendering audio DSP...");
  }, 40);

  try {
    const rendered = await ctx.startRendering();
    return rendered;
  } finally {
    clearInterval(timer);
  }
}

async function normalizeOnly(buffer: AudioBuffer): Promise<AudioBuffer> {
  if (buffer.sampleRate === TARGET_RATE && buffer.numberOfChannels === 2) return buffer;
  return renderGraph(buffer, 1, (_c, s, out) => s.connect(out));
}

// Smooth loudness normalization: brings quiet outputs up to a consistent
// ceiling without ever re-introducing clipping.
function normalizePeak(buffer: AudioBuffer, target = 0.95): AudioBuffer {
  let peak = 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < d.length; i++) {
      const a = Math.abs(d[i]);
      if (a > peak) peak = a;
    }
  }
  if (peak < 0.0002) return buffer;
  let gain = target / peak;
  gain = Math.min(2.5, gain); // cap make-up to avoid lifting hiss
  if (peak > 1.0 && gain > 1) gain = 1;
  if (Math.abs(gain - 1) < 0.012) return buffer;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const d = buffer.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] *= gain;
  }
  return buffer;
}

// ---------------------------------------------------------------- helpers

// Decorrelated stereo impulse response: early reflections + a lowpass-damped
// noise tail. The one-pole damping removes the harsh "metallic" top end that
// naive noise-based reverbs produce, giving a much smoother, natural tail.
const impulseCache = new Map<string, AudioBuffer>();

function impulseResponse(ctx: BaseAudioContext, seconds: number, decay: number): AudioBuffer {
  const key = `${seconds.toFixed(2)}_${decay.toFixed(2)}`;
  if (impulseCache.has(key)) {
    return impulseCache.get(key)!;
  }
  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.floor(sr * seconds));
  const buf = ctx.createBuffer(2, len, sr);
  const earlyTaps = [0.011, 0.019, 0.029, 0.043, 0.061];
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const noise = Math.random() * 2 - 1;
      lp += 0.32 * (noise - lp); // lowpass: darker, smoother tail
      d[i] = lp * Math.pow(1 - t, decay);
    }
    for (const tapSec of earlyTaps) {
      const tap = Math.floor(tapSec * sr);
      if (tap < len) d[tap] += (Math.random() * 0.5 - 0.25) * 0.7;
    }
  }
  impulseCache.set(key, buf);
  return buf;
}

function addReverb(
  ctx: OfflineAudioContext,
  input: AudioNode,
  output: AudioNode,
  amount: number,
  decay: number,
  wet: number
) {
  if (amount <= 0.001) return;
  const conv = ctx.createConvolver();
  conv.buffer = impulseResponse(ctx, 0.9 + decay * 1.8, 1.4 + decay * 0.55);
  const send = ctx.createGain();
  send.gain.value = amount;
  const wetG = ctx.createGain();
  wetG.gain.value = wet;
  input.connect(send);
  send.connect(conv);
  conv.connect(wetG);
  wetG.connect(output);
}

// Mid/side stereo width matrix (equal-power for width = 1).
function applyStereoWidth(ctx: OfflineAudioContext, input: AudioNode, output: AudioNode, width: number) {
  const splitter = ctx.createChannelSplitter(2);
  const merger = ctx.createChannelMerger(2);
  input.connect(splitter);
  const w = Math.max(0, width);
  const gLL = ctx.createGain();
  gLL.gain.value = 0.5 + 0.5 * w;
  const gLR = ctx.createGain();
  gLR.gain.value = 0.5 - 0.5 * w;
  const gRL = ctx.createGain();
  gRL.gain.value = 0.5 - 0.5 * w;
  const gRR = ctx.createGain();
  gRR.gain.value = 0.5 + 0.5 * w;
  splitter.connect(gLL, 0);
  splitter.connect(gLR, 0);
  splitter.connect(gRL, 1);
  splitter.connect(gRR, 1);
  gLL.connect(merger, 0, 0);
  gRL.connect(merger, 0, 0);
  gLR.connect(merger, 0, 1);
  gRR.connect(merger, 0, 1);
  merger.connect(output);
}

function makeTanhCurve(k: number): Float32Array<ArrayBuffer> {
  const n = 2048;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * k);
  }
  return curve;
}

function makeBitcrushCurve(amount: number): Float32Array<ArrayBuffer> {
  const bits = Math.max(3, 16 - Math.round(amount * 12));
  const levels = Math.pow(2, bits);
  const n = 2048;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.round((x * levels) / 2) / (levels / 2);
  }
  return curve;
}

function makeNoiseBuffer(ctx: BaseAudioContext, channels: number): AudioBuffer {
  const sr = ctx.sampleRate;
  const buf = ctx.createBuffer(channels, sr, sr);
  for (let c = 0; c < channels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < sr; i++) d[i] = Math.random() * 2 - 1;
  }
  return buf;
}

function rateFromParams(params: Record<string, number>): number {
  const speed = params.speed ?? 1;
  const pitch = params.pitch ?? 0;
  return speed * Math.pow(2, pitch / 12);
}

// ---------------------------------------------------------------- spatial

function buildSpatial(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>, level: number) {
  const rotation = params.rotation ?? 0.1;
  const width = params.width ?? 1;
  const depth = params.depth ?? 0.4;
  const reverbAmt = params.reverb ?? 0.3;
  const stereo = params.stereo ?? 1.2;
  const layers = level + 1;
  const duration = ctx.length / ctx.sampleRate;

  // distance wobble — makes "depth" audible as the source moves near/far
  const dist = ctx.createGain();
  dist.gain.value = 1;
  const ampLfo = ctx.createOscillator();
  ampLfo.type = "sine";
  ampLfo.frequency.value = Math.max(0.08, rotation * 0.7);
  const ampDepth = ctx.createGain();
  ampDepth.gain.value = depth * 0.32;
  ampLfo.connect(ampDepth);
  ampDepth.connect(dist.gain);
  ampLfo.start(0);
  ampLfo.stop(duration);
  src.connect(dist);

  const sum = ctx.createGain();
  sum.gain.value = 1;

  for (let i = 0; i < layers; i++) {
    const pan = ctx.createStereoPanner();
    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = rotation * (1 + i * 0.23);
    const dir = i % 2 === 0 ? 1 : -1;
    const panDepth = ctx.createGain();
    panDepth.gain.value = width * Math.min(1, 0.55 + i * 0.18) * dir;
    const layerGain = ctx.createGain();
    layerGain.gain.value = 1 / layers;
    lfo.connect(panDepth);
    panDepth.connect(pan.pan);
    dist.connect(pan);
    pan.connect(layerGain);
    layerGain.connect(sum);
    lfo.start(0);
    lfo.stop(duration);
  }

  applyStereoWidth(ctx, sum, out, stereo);
  if (reverbAmt > 0.001) addReverb(ctx, src, out, reverbAmt, 2 + depth * 2, 0.5);
}

function buildHrtf(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const rotation = params.rotation ?? 0.1;
  const elevation = params.depth ?? 0.7;
  const radius = params.width ?? 1;
  const reverbAmt = params.reverb ?? 0.35;
  const duration = ctx.length / ctx.sampleRate;

  const panner = ctx.createPanner();
  panner.panningModel = "HRTF";
  panner.distanceModel = "inverse";
  panner.refDistance = 1;
  panner.rolloffFactor = 0.5;

  const r = 0.6 + radius * 1.6;
  const step = 0.04;
  const steps = Math.ceil(duration / step);
  for (let i = 0; i <= steps; i++) {
    const t = i * step;
    const a = 2 * Math.PI * t * rotation;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const y = Math.sin(a * 0.5) * elevation * 1.3;
    panner.positionX.setValueAtTime(x, t);
    panner.positionY.setValueAtTime(y, t);
    panner.positionZ.setValueAtTime(z, t);
  }
  src.connect(panner);
  panner.connect(out);
  if (reverbAmt > 0.001) addReverb(ctx, src, out, reverbAmt, 2.5, 0.5);
}

function buildStereoWide(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const width = params.width ?? 1.6;
  const spreadMs = params.delay ?? 8;
  const splitter = ctx.createChannelSplitter(2);
  src.connect(splitter);
  const delayR = ctx.createDelay(0.05);
  delayR.delayTime.value = spreadMs / 1000;
  const merger = ctx.createChannelMerger(2);
  splitter.connect(merger, 0, 0);
  splitter.connect(delayR, 1);
  delayR.connect(merger, 0, 1);
  applyStereoWidth(ctx, merger, out, width);
}

// ---------------------------------------------------------------- mood

function buildLofi(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const sat = params.saturation ?? 0.5;
  const noise = params.noise ?? 0.35;
  const lowpass = params.lowpass ?? 4200;
  const bitcrush = params.bitcrush ?? 0.3;
  const reverbAmt = params.reverb ?? 0.2;
  const warmth = params.warmth ?? 0.5;

  const drive = ctx.createWaveShaper();
  drive.curve = makeTanhCurve(1 + sat * 5);
  drive.oversample = "4x";
  const crush = ctx.createWaveShaper();
  crush.curve = makeBitcrushCurve(bitcrush);
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = lowpass;
  lp.Q.value = 0.6;
  const hs = ctx.createBiquadFilter();
  hs.type = "highshelf";
  hs.frequency.value = 6000;
  hs.gain.value = -warmth * 7;

  src.connect(drive);
  drive.connect(crush);
  crush.connect(lp);
  lp.connect(hs);
  hs.connect(out);

  if (noise > 0.001) {
    const nb = ctx.createBufferSource();
    nb.buffer = makeNoiseBuffer(ctx, 2);
    nb.loop = true;
    const nf = ctx.createBiquadFilter();
    nf.type = "bandpass";
    nf.frequency.value = 3200;
    nf.Q.value = 0.5;
    const ng = ctx.createGain();
    ng.gain.value = noise * 0.04;
    nb.connect(nf);
    nf.connect(ng);
    ng.connect(out);
    nb.start(0);
  }
  if (reverbAmt > 0.001) addReverb(ctx, src, out, reverbAmt, 2, 0.5);
}

function buildSlowedReverb(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const reverbAmt = params.reverb ?? 0.55;
  const decay = params.decay ?? 3.5;
  const wet = params.wet ?? 0.45;
  const dry = ctx.createGain();
  dry.gain.value = 1 - wet * 0.6;
  src.connect(dry);
  dry.connect(out);
  if (reverbAmt > 0.001) addReverb(ctx, src, out, reverbAmt, decay, wet);
}

function buildReverb(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const amount = params.amount ?? 0.45;
  const decay = params.decay ?? 3;
  const wet = params.wet ?? 0.4;
  const dry = ctx.createGain();
  dry.gain.value = 1 - wet * 0.6;
  src.connect(dry);
  dry.connect(out);
  if (amount > 0.001) addReverb(ctx, src, out, amount, decay, wet);
}

function buildNightcore(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const treble = params.treble ?? 3;
  const hs = ctx.createBiquadFilter();
  hs.type = "highshelf";
  hs.frequency.value = 8000;
  hs.gain.value = treble;
  src.connect(hs);
  hs.connect(out);
}

function buildEcho(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const amount = params.amount ?? 0.4;
  const time = (params.time ?? 320) / 1000;
  const feedback = params.feedback ?? 0.45;
  const wet = params.wet ?? 0.5;
  const dry = ctx.createGain();
  dry.gain.value = 1 - wet * 0.5;
  src.connect(dry);
  dry.connect(out);
  if (amount <= 0.001) return;

  const delay = ctx.createDelay(2);
  delay.delayTime.value = time;
  const fb = ctx.createGain();
  fb.gain.value = feedback;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 3400;
  const send = ctx.createGain();
  send.gain.value = amount;
  const wetG = ctx.createGain();
  wetG.gain.value = wet;
  src.connect(send);
  send.connect(delay);
  delay.connect(tone);
  tone.connect(fb);
  fb.connect(delay);
  tone.connect(wetG);
  wetG.connect(out);
}

// ---------------------------------------------------------------- enhance

function buildBassBoost(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const bass = params.bass ?? 8;
  const freq = params.freq ?? 100;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 28;
  hp.Q.value = 0.7;
  const ls = ctx.createBiquadFilter();
  ls.type = "lowshelf";
  ls.frequency.value = freq;
  ls.gain.value = bass;
  src.connect(hp);
  hp.connect(ls);
  ls.connect(out);
}

function buildDeepBass(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const bass = params.bass ?? 10;
  const sub = params.sub ?? 0.6;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 26;
  hp.Q.value = 0.7;
  const ls = ctx.createBiquadFilter();
  ls.type = "lowshelf";
  ls.frequency.value = 90;
  ls.gain.value = bass;
  src.connect(hp);
  hp.connect(ls);
  ls.connect(out);

  if (sub > 0.001) {
    const lp1 = ctx.createBiquadFilter();
    lp1.type = "lowpass";
    lp1.frequency.value = 110;
    const sh = ctx.createWaveShaper();
    sh.curve = makeTanhCurve(3);
    sh.oversample = "4x";
    const lp2 = ctx.createBiquadFilter();
    lp2.type = "lowpass";
    lp2.frequency.value = 150;
    const subG = ctx.createGain();
    subG.gain.value = sub * 0.7;
    src.connect(lp1);
    lp1.connect(sh);
    sh.connect(lp2);
    lp2.connect(subG);
    subG.connect(out);
  }
}

function buildClearVoice(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const presence = params.presence ?? 4;
  const clarity = params.clarity ?? 3;
  const compression = params.compression ?? 0.5;
  const air = params.air ?? 2;

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 90;
  hp.Q.value = 0.7;
  const cl = ctx.createBiquadFilter();
  cl.type = "peaking";
  cl.frequency.value = 1800;
  cl.gain.value = clarity;
  cl.Q.value = 1.4;
  const pr = ctx.createBiquadFilter();
  pr.type = "peaking";
  pr.frequency.value = 3000;
  pr.gain.value = presence;
  pr.Q.value = 1.0;
  const airF = ctx.createBiquadFilter();
  airF.type = "highshelf";
  airF.frequency.value = 10000;
  airF.gain.value = air;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -22 + compression * 10;
  comp.ratio.value = 2 + compression * 3;
  comp.attack.value = 0.004;
  comp.release.value = 0.16;

  src.connect(hp);
  hp.connect(cl);
  cl.connect(pr);
  pr.connect(airF);
  airF.connect(comp);
  comp.connect(out);
}

function buildVocalBoost(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const boost = params.boost ?? 6;
  const freq = params.freq ?? 2200;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 100;
  const peak = ctx.createBiquadFilter();
  peak.type = "peaking";
  peak.frequency.value = freq;
  peak.gain.value = boost;
  peak.Q.value = 1.2;
  src.connect(hp);
  hp.connect(peak);
  peak.connect(out);
}

function buildTrebleBoost(ctx: OfflineAudioContext, src: AudioBufferSourceNode, out: AudioNode, params: Record<string, number>) {
  const treble = params.treble ?? 7;
  const freq = params.freq ?? 8000;
  const hs = ctx.createBiquadFilter();
  hs.type = "highshelf";
  hs.frequency.value = freq;
  hs.gain.value = treble;
  src.connect(hs);
  hs.connect(out);
}

// ------------------------------------------------- granular (pitch / time)

function cubic(data: Float32Array, x: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const p0 = data[i - 1] ?? data[i] ?? 0;
  const p1 = data[i] ?? 0;
  const p2 = data[i + 1] ?? p1;
  const p3 = data[i + 2] ?? p2;
  const a = -0.5 * p0 + 1.5 * p1 - 1.5 * p2 + 0.5 * p3;
  const b = p0 - 2.5 * p1 + 2 * p2 - 0.5 * p3;
  const c = -0.5 * p0 + 0.5 * p2;
  const d = p1;
  return ((a * f + b) * f + c) * f + d;
}

function resample(data: Float32Array, factor: number): Float32Array {
  const outLen = Math.max(1, Math.round(data.length * factor));
  const out = new Float32Array(outLen);
  for (let i = 0; i < outLen; i++) {
    out[i] = cubic(data, i / factor);
  }
  return out;
}

function timeStretch(data: Float32Array, alpha: number): Float32Array {
  const win = 2048;
  const hop = win / 4;
  const outLen = Math.max(win, Math.round(data.length * alpha));
  const out = new Float32Array(outLen);
  const norm = new Float32Array(outLen);
  const w = new Float32Array(win);
  for (let i = 0; i < win; i++) w[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (win - 1));
  let inPos = 0;
  let outPos = 0;
  while (inPos + win <= data.length && outPos + win <= outLen) {
    for (let i = 0; i < win; i++) {
      out[outPos + i] += data[inPos + i] * w[i];
      norm[outPos + i] += w[i];
    }
    inPos += hop;
    outPos += Math.round(hop * alpha);
  }
  for (let i = 0; i < outLen; i++) {
    if (norm[i] > 1e-4) out[i] /= norm[i];
  }
  return out;
}

function pitchShiftBuffer(buffer: AudioBuffer, semitones: number): AudioBuffer {
  const p = Math.pow(2, semitones / 12);
  const sr = buffer.sampleRate;
  const out = new AudioBuffer({ length: buffer.length, numberOfChannels: buffer.numberOfChannels, sampleRate: sr });
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    const stretched = timeStretch(data, p);
    const shifted = resample(stretched, 1 / p);
    const target = out.getChannelData(c);
    for (let i = 0; i < target.length; i++) target[i] = shifted[i] ?? 0;
  }
  return out;
}

// ---------------------------------------------------------------- dispatch

export async function processBuffer(
  buffer: AudioBuffer,
  effectId: string,
  params: Record<string, number>,
  onProgress?: ProgressCallback
): Promise<AudioBuffer> {
  onProgress?.(0.05, "Analyzing audio & channels...");
  const stereo = toStereo(buffer);
  onProgress?.(0.15, "Setting up DSP node graph...");
  let out: AudioBuffer;

  const run = (rate: number, build: BuildFn) => renderGraph(stereo, rate, build, onProgress);

  switch (effectId) {
    case "8d":
      out = await run(1, (c, s, o) => buildSpatial(c, s, o, params, 0));
      break;
    case "16d":
      out = await run(1, (c, s, o) => buildSpatial(c, s, o, params, 1));
      break;
    case "32d":
      out = await run(1, (c, s, o) => buildSpatial(c, s, o, params, 2));
      break;
    case "3d":
      out = await run(1, (c, s, o) => buildHrtf(c, s, o, params));
      break;
    case "stereowide":
      out = await run(1, (c, s, o) => buildStereoWide(c, s, o, params));
      break;
    case "lofi":
      out = await run(1, (c, s, o) => buildLofi(c, s, o, params));
      break;
    case "slowed":
      out = await run(rateFromParams(params), (_c, s, o) => s.connect(o));
      break;
    case "slowedreverb":
      out = await run(rateFromParams(params), (c, s, o) => buildSlowedReverb(c, s, o, params));
      break;
    case "reverb":
      out = await run(1, (c, s, o) => buildReverb(c, s, o, params));
      break;
    case "nightcore":
      out = await run(rateFromParams(params), (c, s, o) => buildNightcore(c, s, o, params));
      break;
    case "speedup":
      out = await run(rateFromParams(params), (_c, s, o) => s.connect(o));
      break;
    case "echo":
      out = await run(1, (c, s, o) => buildEcho(c, s, o, params));
      break;
    case "bassboost":
      out = await run(1, (c, s, o) => buildBassBoost(c, s, o, params));
      break;
    case "deepbass":
      out = await run(1, (c, s, o) => buildDeepBass(c, s, o, params));
      break;
    case "clearvoice":
      out = await run(1, (c, s, o) => buildClearVoice(c, s, o, params));
      break;
    case "vocalboost":
      out = await run(1, (c, s, o) => buildVocalBoost(c, s, o, params));
      break;
    case "trebleboost":
      out = await run(1, (c, s, o) => buildTrebleBoost(c, s, o, params));
      break;
    case "pitchshift": {
      const semitones = params.semitones ?? 0;
      const rate = Math.pow(2, semitones / 12);
      out = await run(rate, (_c, s, o) => s.connect(o));
      break;
    }
    default:
      out = await run(1, (_c, s, o) => s.connect(o));
  }

  onProgress?.(0.92, "Normalizing peak levels & limiter...");
  const finalBuffer = normalizePeak(out);
  onProgress?.(1.0, "Done!");
  return finalBuffer;
}

// ---------------------------------------------------------------- demo track

function note(
  ctx: OfflineAudioContext,
  dest: AudioNode,
  o: { f: number; t: number; d: number; type: OscillatorType; g: number; lp?: number }
) {
  const osc = ctx.createOscillator();
  osc.type = o.type;
  osc.frequency.value = o.f;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, o.t);
  env.gain.exponentialRampToValueAtTime(o.g, o.t + 0.015);
  env.gain.exponentialRampToValueAtTime(0.0001, o.t + o.d);
  let node: AudioNode = osc;
  if (o.lp) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = o.lp;
    node.connect(lp);
    node = lp;
  }
  node.connect(env);
  env.connect(dest);
  osc.start(o.t);
  osc.stop(o.t + o.d + 0.05);
}

export async function createDemoBuffer(): Promise<AudioBuffer> {
  const sr = TARGET_RATE;
  const bpm = 98;
  const beat = 60 / bpm;
  const bars = 8;
  const total = bars * 4 * beat + 1.5;
  const ctx = new OfflineAudioContext(2, Math.ceil(total * sr), sr);
  const master = ctx.createGain();
  master.gain.value = 0.82;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -1;
  limiter.knee.value = 0;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.12;
  master.connect(limiter);
  limiter.connect(ctx.destination);

  const chords = [
    [220.0, 261.63, 329.63],
    [174.61, 220.0, 261.63],
    [196.0, 246.94, 293.66],
    [164.81, 196.0, 246.94],
  ];
  const roots = [110.0, 87.31, 98.0, 82.41];

  for (let bar = 0; bar < bars; bar++) {
    const t0 = bar * 4 * beat;
    const chord = chords[bar % 4];
    const root = roots[bar % 4];

    for (let b = 0; b < 4; b++) {
      const t = t0 + b * beat;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.exponentialRampToValueAtTime(1.0, t + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(env);
      env.connect(master);
      osc.start(t);
      osc.stop(t + 0.3);
    }

    for (let b = 0; b < 4; b++) {
      const t = t0 + b * beat + beat / 2;
      const len = Math.floor(sr * 0.05);
      const nbuf = ctx.createBuffer(1, len, sr);
      const nd = nbuf.getChannelData(0);
      for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
      const ns = ctx.createBufferSource();
      ns.buffer = nbuf;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 7000;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.16, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      ns.connect(hp);
      hp.connect(env);
      env.connect(master);
      ns.start(t);
    }

    for (const b of [1, 3]) {
      const t = t0 + b * beat;
      const len = Math.floor(sr * 0.2);
      const nbuf = ctx.createBuffer(1, len, sr);
      const nd = nbuf.getChannelData(0);
      for (let i = 0; i < len; i++) nd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const ns = ctx.createBufferSource();
      ns.buffer = nbuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1900;
      bp.Q.value = 0.8;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.4, t);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      ns.connect(bp);
      bp.connect(env);
      env.connect(master);
      ns.start(t);
    }

    note(ctx, master, { f: root, t: t0, d: 4 * beat, type: "sawtooth", g: 0.26, lp: 380 });
    note(ctx, master, { f: root * 2, t: t0 + 2 * beat, d: 2 * beat, type: "square", g: 0.09, lp: 600 });

    for (const f of chord) {
      note(ctx, master, { f, t: t0, d: 4 * beat, type: "sawtooth", g: 0.065, lp: 1500 });
      note(ctx, master, { f: f * 1.005, t: t0, d: 4 * beat, type: "sawtooth", g: 0.065, lp: 1500 });
    }

    const arp = [chord[0] * 2, chord[1] * 2, chord[2] * 2, chord[1] * 2];
    for (let b = 0; b < 4; b++) {
      note(ctx, master, { f: arp[b], t: t0 + b * beat, d: 0.5, type: "triangle", g: 0.13, lp: 3000 });
    }
  }

  return ctx.startRendering();
}
