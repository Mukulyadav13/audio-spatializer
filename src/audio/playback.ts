import { getContext } from "./context";

export class PlaybackEngine {
  private ctx: AudioContext;
  private gain: GainNode;
  private analyser: AnalyserNode;
  private buffer: AudioBuffer | null = null;
  private source: AudioBufferSourceNode | null = null;
  private startTime = 0;
  private offset = 0;
  private _rate = 1;
  private _playing = false;
  onEnded: (() => void) | null = null;

  constructor() {
    this.ctx = getContext();
    this.gain = this.ctx.createGain();
    this.gain.gain.value = 0.9;
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.82;
    this.gain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
  }

  load(buffer: AudioBuffer) {
    this.stop();
    this.buffer = buffer;
    this.offset = 0;
  }

  get duration(): number {
    return this.buffer?.duration ?? 0;
  }
  get playing(): boolean {
    return this._playing;
  }
  get rate(): number {
    return this._rate;
  }

  async play() {
    if (!this.buffer) return;
    if (this.ctx.state === "suspended") await this.ctx.resume();
    this.stopSource();
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer;
    src.playbackRate.value = this._rate;
    src.connect(this.gain);
    src.start(0, this.offset % this.buffer.duration);
    this.source = src;
    this.startTime = this.ctx.currentTime;
    this._playing = true;
    src.onended = () => {
      this._playing = false;
      this.offset = 0;
      this.source = null;
      this.onEnded?.();
    };
  }

  pause() {
    if (!this._playing) return;
    this.offset = this.currentTime;
    this.stopSource();
    this._playing = false;
  }

  stop() {
    this.offset = 0;
    this.stopSource();
    this._playing = false;
  }

  seek(t: number) {
    this.offset = Math.max(0, Math.min(this.duration, t));
    if (this._playing) void this.play();
  }

  setRate(r: number) {
    this._rate = r;
    if (this.source) this.source.playbackRate.value = r;
  }

  setVolume(v: number) {
    this.gain.gain.value = v;
  }

  get currentTime(): number {
    if (this._playing && this.source && this.buffer) {
      const t = this.offset + (this.ctx.currentTime - this.startTime) * this._rate;
      return Math.min(this.buffer.duration, t);
    }
    return this.offset;
  }

  getFrequency(): Uint8Array {
    const d = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(d);
    return d;
  }

  getLevel(): number {
    const d = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(d);
    let sum = 0;
    for (let i = 0; i < d.length; i++) sum += d[i] * d[i];
    return Math.sqrt(sum / d.length);
  }

  private stopSource() {
    if (this.source) {
      const s = this.source;
      s.onended = null;
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
      try {
        s.disconnect();
      } catch {
        /* ignore */
      }
      this.source = null;
    }
  }
}
