import { useEffect, useMemo, useRef } from "react";
import type { PlaybackEngine } from "../audio/playback";

// ---------------------------------------------------------------- waveform

export function computePeaks(buffer: AudioBuffer, buckets: number): number[] {
  const data = buffer.getChannelData(0);
  const per = Math.max(1, Math.floor(data.length / buckets));
  const peaks = new Array(buckets).fill(0);
  for (let i = 0; i < buckets; i++) {
    const start = i * per;
    const end = Math.min(start + per, data.length);
    let min = 1;
    let max = -1;
    for (let j = start; j < end; j++) {
      const v = data[j];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    peaks[i] = Math.max(Math.abs(min), Math.abs(max));
  }
  return peaks;
}

export function Waveform({
  buffer,
  engine,
  color = "#8b5cf6",
  height = 72,
}: {
  buffer: AudioBuffer;
  engine?: PlaybackEngine | null;
  color?: string;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const peaks = useMemo(() => computePeaks(buffer, 200), [buffer]);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const g = canvas.getContext("2d");
      if (!g) return;
      const w = canvas.width;
      const h = canvas.height;
      g.clearRect(0, 0, w, h);
      const n = peaks.length;
      const barW = w / n;
      const progress = engine ? engine.currentTime / (engine.duration || 1) : 0;
      const playedX = progress * w;

      for (let i = 0; i < n; i++) {
        const v = peaks[i];
        const bh = Math.max(1.5, v * (h - 6));
        const x = i * barW;
        g.fillStyle = x <= playedX ? color : "rgba(255,255,255,0.14)";
        g.beginPath();
        g.roundRect(x + 0.5, (h - bh) / 2, Math.max(1, barW - 1), bh, 1.5);
        g.fill();
      }
      // playhead
      if (engine) {
        g.fillStyle = "rgba(255,255,255,0.9)";
        g.fillRect(playedX, 0, 1.5, h);
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [peaks, engine, color]);

  return (
    <canvas
      ref={canvasRef}
      width={900}
      height={height}
      className="block w-full"
      style={{ height }}
    />
  );
}

// ------------------------------------------------- spatial visualizer

export function SpatialVisualizer({
  engine,
  rotationSpeed = 0.1,
  color = "#8b5cf6",
  size = 220,
}: {
  engine: PlaybackEngine | null;
  rotationSpeed?: number;
  color?: string;
  size?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rotRef = useRef(0);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      const dt = (now - last) / 1000;
      last = now;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const g = canvas.getContext("2d");
      if (!g) return;
      const w = canvas.width;
      const h = canvas.height;
      g.clearRect(0, 0, w, h);

      const cx = w / 2;
      const cy = h / 2;
      const freq = engine?.getFrequency();
      const playing = engine?.playing;

      // idle slow rotation + effect-driven spin
      rotRef.current += (playing ? rotationSpeed * 2.5 : 0.15) * dt * Math.PI * 2;

      const bars = 64;
      const R = Math.min(cx, cy) * 0.62;
      const R0 = Math.min(cx, cy) * 0.32;

      // glow
      g.save();
      const grad = g.createRadialGradient(cx, cy, R0 * 0.4, cx, cy, R + 20);
      grad.addColorStop(0, color + "22");
      grad.addColorStop(1, "transparent");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(cx, cy, R + 20, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // ring
      g.beginPath();
      g.arc(cx, cy, R0, 0, Math.PI * 2);
      g.strokeStyle = "rgba(255,255,255,0.08)";
      g.lineWidth = 1;
      g.stroke();

      for (let i = 0; i < bars; i++) {
        const angle = rotRef.current + (i / bars) * Math.PI * 2;
        let mag = 0.12;
        if (freq) {
          const idx = Math.min(freq.length - 1, Math.floor(Math.pow(i / bars, 1.5) * freq.length * 0.8));
          mag = 0.12 + (freq[idx] / 255) * 0.88;
        }
        const len = (R - R0) * mag;
        const x0 = cx + Math.cos(angle) * R0;
        const y0 = cy + Math.sin(angle) * R0;
        const x1 = cx + Math.cos(angle) * (R0 + len);
        const y1 = cy + Math.sin(angle) * (R0 + len);
        g.beginPath();
        g.moveTo(x0, y0);
        g.lineTo(x1, y1);
        g.strokeStyle = color;
        g.globalAlpha = 0.35 + mag * 0.65;
        g.lineWidth = 2;
        g.lineCap = "round";
        g.stroke();
      }
      g.globalAlpha = 1;

      // center
      g.beginPath();
      g.arc(cx, cy, 8, 0, Math.PI * 2);
      g.fillStyle = color;
      g.fill();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [engine, rotationSpeed, color]);

  return <canvas ref={canvasRef} width={size * 2} height={size * 2} className="block" style={{ width: size, height: size }} />;
}

// ------------------------------------------------- spectrum bars

export function SpectrumBars({
  engine,
  color = "#22d3ee",
  bars = 48,
  height = 64,
}: {
  engine: PlaybackEngine | null;
  color?: string;
  bars?: number;
  height?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const g = canvas.getContext("2d");
      if (!g) return;
      const w = canvas.width;
      const h = canvas.height;
      g.clearRect(0, 0, w, h);
      const freq = engine?.getFrequency();
      for (let i = 0; i < bars; i++) {
        const v = freq ? freq[Math.floor((i / bars) * freq.length * 0.7)] / 255 : 0;
        const bh = Math.max(2, v * h);
        const bw = w / bars;
        g.fillStyle = color;
        g.globalAlpha = 0.3 + v * 0.7;
        g.beginPath();
        g.roundRect(i * bw + 1, h - bh, bw - 2, bh, 2);
        g.fill();
      }
      g.globalAlpha = 1;
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [engine, color, bars]);
  return <canvas ref={canvasRef} width={600} height={height} className="block w-full" style={{ height }} />;
}
