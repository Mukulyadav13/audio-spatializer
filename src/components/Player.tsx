import { useEffect, useRef, useState } from "react";
import { PlaybackEngine } from "../audio/playback";
import { formatTime } from "../lib/utils";
import { Waveform } from "./viz";
import { Icon } from "./ui";

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];

export function Player({
  buffer,
  engine: provided,
  accent = "#8b5cf6",
  label,
}: {
  buffer: AudioBuffer;
  engine?: PlaybackEngine;
  accent?: string;
  label?: string;
}) {
  const internalRef = useRef<PlaybackEngine | null>(null);
  if (!provided && !internalRef.current) internalRef.current = new PlaybackEngine();
  const engine = provided ?? internalRef.current!;

  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.9);
  const [rate, setRate] = useState(1);

  useEffect(() => {
    engine.load(buffer);
    setTime(0);
    setPlaying(false);
  }, [buffer, engine]);

  useEffect(() => {
    engine.onEnded = () => setPlaying(false);
    const id = setInterval(() => {
      setTime(engine.currentTime);
      setPlaying(engine.playing);
    }, 200);
    return () => {
      clearInterval(id);
      engine.stop();
    };
  }, [engine]);

  const duration = buffer.duration;
  const toggle = () => {
    if (playing) engine.pause();
    else void engine.play();
    setPlaying(!playing);
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      {label && (
        <div className="mb-3 flex items-center justify-between">
          <span
            className="rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: accent, backgroundColor: `${accent}18` }}
          >
            {label}
          </span>
        </div>
      )}

      <div
        className="cursor-pointer"
        onClick={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const f = (e.clientX - rect.left) / rect.width;
          engine.seek(f * duration);
        }}
      >
        <Waveform buffer={buffer} engine={engine} color={accent} height={72} />
      </div>

      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-black transition-transform hover:scale-105"
          style={{ backgroundColor: accent }}
          aria-label={playing ? "Pause" : "Play"}
        >
          <Icon name={playing ? "pause" : "play"} className="h-5 w-5" />
        </button>

        <div className="font-mono text-xs tabular-nums text-slate-300">
          {formatTime(time)} <span className="text-slate-600">/ {formatTime(duration)}</span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <Icon name="volume" className="h-4 w-4 text-slate-500" />
          <div className="w-20 sm:w-28">
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={volume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVolume(v);
                engine.setVolume(v);
              }}
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15"
              style={{ accentColor: accent }}
            />
          </div>
        </div>

        <select
          value={rate}
          onChange={(e) => {
            const r = Number(e.target.value);
            setRate(r);
            engine.setRate(r);
          }}
          className="rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-xs text-slate-300 outline-none"
        >
          {RATES.map((r) => (
            <option key={r} value={r} className="bg-slate-900">
              {r}×
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
