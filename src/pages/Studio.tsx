import { useEffect, useRef, useState } from "react";
import { PlaybackEngine } from "../audio/playback";
import {
  CATEGORY_META,
  effectsByCategory,
  type EffectCategory,
} from "../audio/effects";
import { buildFilename, FORMATS } from "../audio/encoder";
import { formatBytes, formatTime } from "../lib/utils";
import { EffectControls } from "../components/effect";
import { Player } from "../components/Player";
import { SpatialVisualizer, SpectrumBars } from "../components/viz";
import { Button, Icon, Segmented } from "../components/ui";
import { useStudio } from "../context/Studio";

const ORDER: EffectCategory[] = ["spatial", "mood", "enhance"];
const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";

export default function Studio() {
  const s = useStudio();
  const previewRef = useRef<PlaybackEngine | null>(null);
  if (!previewRef.current) previewRef.current = new PlaybackEngine();
  const preview = previewRef.current;

  const displayBuffer = s.processedBuffer ?? s.originalBuffer;

  useEffect(() => {
    if (displayBuffer) preview.load(displayBuffer);
  }, [displayBuffer, preview]);

  useEffect(() => {
    if (s.status === "done") void preview.play();
  }, [s.status, preview]);

  const accent = s.effect?.accent ?? "#8b5cf6";
  const rotation = s.params.rotation ?? 0.1;

  if (s.status === "empty") {
    return <UploadZone />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      {/* file info bar */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/15 text-violet-300">
          <Icon name="music" className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-white">{s.fileName || "audio"}</p>
          <p className="text-xs text-slate-500">
            {s.fileFormat} · {s.fileSize > 0 ? formatBytes(s.fileSize) : "demo"} · {formatTime(s.duration)}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="sm" icon="reset" onClick={s.reset}>
            Change audio
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* left */}
        <div className="space-y-6 lg:col-span-2">
          {/* effect picker */}
          <div className={card}>
            <h3 className="mb-4 flex items-center gap-2 font-display text-base font-semibold text-white">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 text-xs text-violet-300">
                1
              </span>
              Choose an effect
            </h3>
            <div className="space-y-4">
              {ORDER.map((cat) => (
                <div key={cat}>
                  <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                    {CATEGORY_META[cat].label}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {effectsByCategory(cat).map((e) => {
                      const active = s.effectId === e.id;
                      return (
                        <button
                          key={e.id}
                          type="button"
                          onClick={() => s.selectEffect(e.id)}
                          className="rounded-xl border px-3 py-2 text-xs font-medium transition-all"
                          style={
                            active
                              ? { borderColor: e.accent, backgroundColor: `${e.accent}1f`, color: "#fff", boxShadow: `0 0 16px ${e.accent}33` }
                              : { borderColor: "rgba(255,255,255,0.1)", color: "#cbd5e1", backgroundColor: "rgba(255,255,255,0.02)" }
                          }
                        >
                          <span className="mr-1">{e.icon}</span>
                          {e.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* controls */}
          {s.effect && (
            <div className={card}>
              <div className="mb-1 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-semibold text-white">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 text-xs text-violet-300">
                    2
                  </span>
                  {s.effect.icon} {s.effect.name}
                </h3>
              </div>
              <p className="mb-5 text-xs text-slate-400">{s.effect.description}</p>
              <EffectControls def={s.effect} params={s.params} onChange={s.setParam} onPreset={s.applyPreset} />
            </div>
          )}

          {/* process */}
          <div className={card}>
            <h3 className="mb-4 flex items-center gap-2 font-display text-base font-semibold text-white">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/20 text-xs text-violet-300">
                3
              </span>
              Process audio
            </h3>

            {s.status === "processing" ? (
              <div className="space-y-3 rounded-xl border border-white/10 bg-black/40 p-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 font-medium text-white">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-violet-400 opacity-75" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-violet-500" />
                    </span>
                    {s.progressLabel || "Processing audio..."}
                  </span>
                  <span className="font-mono text-sm font-bold text-violet-300">
                    {Math.round(s.progress * 100)}%
                  </span>
                </div>

                {/* Progress time bar */}
                <div className="relative h-3.5 w-full overflow-hidden rounded-full border border-white/10 bg-slate-900/80 p-0.5 shadow-inner">
                  <div
                    className="h-full rounded-full transition-all duration-150 ease-out"
                    style={{
                      width: `${Math.max(4, Math.min(100, s.progress * 100))}%`,
                      backgroundImage: `linear-gradient(90deg, #8b5cf6, ${accent}, #06b6d4)`,
                      boxShadow: `0 0 16px ${accent}aa`,
                    }}
                  />
                </div>

                {/* Time remaining & speed statistics bar */}
                <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono text-[11px]">
                  <div className="rounded-lg border border-white/5 bg-white/[0.02] px-2 py-1.5">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-sans">Elapsed</span>
                    <span className="text-slate-200">{s.elapsedSeconds.toFixed(1)}s</span>
                  </div>
                  <div className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2 py-1.5">
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-violet-300 font-sans">Time Left</span>
                    <span className="font-bold text-violet-200">
                      {s.remainingSeconds > 0 ? `${s.remainingSeconds.toFixed(1)}s` : "Calculating..."}
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/5 bg-white/[0.02] px-2 py-1.5">
                    <span className="block text-[10px] uppercase tracking-wider text-slate-500 font-sans">Speed</span>
                    <span className="text-cyan-300">
                      {s.renderSpeed > 0 ? `${s.renderSpeed.toFixed(1)}x` : "Fast"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <Button
                size="lg"
                className="w-full"
                icon="sparkle"
                disabled={!s.effect}
                onClick={() => void s.process()}
              >
                {s.status === "done" ? "Re-process Audio" : "Process Audio"}
              </Button>
            )}
          </div>

          {/* result player */}
          {displayBuffer && (
            <div className={card}>
              <h3 className="mb-4 font-display text-base font-semibold text-white">
                {s.status === "done" ? "Processed result" : "Your audio"}
              </h3>
              <Player
                buffer={displayBuffer}
                engine={preview}
                accent={accent}
                label={s.status === "done" ? `${s.effect?.name ?? "Processed"} · ready` : "Original"}
              />
            </div>
          )}
        </div>

        {/* right */}
        <div className="space-y-6">
          <div className={card}>
            <h3 className="mb-3 font-display text-base font-semibold text-white">Live view</h3>
            <div className="flex justify-center">
              <SpatialVisualizer engine={preview} rotationSpeed={rotation} color={accent} />
            </div>
            <div className="mt-3">
              <SpectrumBars engine={preview} color={accent} />
            </div>
          </div>

          {s.status === "done" && <DownloadPanel />}
        </div>
      </div>

      {/* A/B compare */}
      {s.status === "done" && s.originalBuffer && s.processedBuffer && <ABCompare />}
    </div>
  );
}

// ---------------------------------------------------------------- upload

function UploadZone() {
  const s = useStudio();
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <div className="mb-8 text-center">
        <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 text-xs font-medium text-slate-500">
          {["Upload", "Choose effect", "Customize", "Process", "Listen", "Download"].map((step, i, arr) => (
            <span key={step} className="flex items-center gap-1.5">
              <span className={i === 0 ? "text-violet-300" : ""}>{step}</span>
              {i < arr.length - 1 && <span className="text-slate-700">→</span>}
            </span>
          ))}
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) void s.loadFile(f);
        }}
        className={`flex flex-col items-center justify-center rounded-3xl border-2 border-dashed p-12 text-center transition-colors ${
          drag ? "border-violet-400 bg-violet-500/10" : "border-white/15 bg-white/[0.02]"
        }`}
      >
        <span className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300">
          <Icon name="upload" className="h-7 w-7" />
        </span>
        <h2 className="font-display text-xl font-semibold text-white">Drag & drop your audio</h2>
        <p className="mt-1.5 text-sm text-slate-400">MP3 · WAV · FLAC · M4A · AAC · OGG — up to 150 MB</p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button icon="upload" onClick={() => inputRef.current?.click()} disabled={s.loading}>
            Choose Audio File
          </Button>
          <Button variant="outline" icon="headphones" onClick={() => void s.loadDemo()} disabled={s.loading}>
            Try the demo track
          </Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".mp3,.wav,.flac,.m4a,.aac,.ogg,audio/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void s.loadFile(f);
            e.target.value = "";
          }}
        />
        {s.loading && (
          <p className="mt-4 flex items-center gap-2 text-sm text-slate-400">
            <span className="h-2 w-2 animate-ping rounded-full bg-violet-400" />
            Decoding audio…
          </p>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-slate-600">
        Files are processed entirely in your browser and are never uploaded to a server.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------- download

function DownloadPanel() {
  const s = useStudio();
  const accent = s.effect?.accent ?? "#8b5cf6";
  const filename = buildFilename(s.fileName || "audio", s.effect?.slug ?? "processed", s.outputFormat);

  return (
    <div className={card}>
      <h3 className="mb-4 font-display text-base font-semibold text-white">Download</h3>

      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Format</p>
      <Segmented
        options={FORMATS.map((f) => ({ value: f.id, label: f.label }))}
        value={s.outputFormat}
        onChange={s.setOutputFormat}
        color={accent}
      />

      {s.outputFormat === "mp3" && (
        <>
          <p className="mb-1.5 mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Quality</p>
          <Segmented
            options={s.bitrates.map((b) => ({ value: String(b), label: `${b}` }))}
            value={String(s.bitrate)}
            onChange={(v) => s.setBitrate(Number(v))}
            color={accent}
          />
        </>
      )}

      <p className="mt-4 truncate rounded-lg border border-white/10 bg-black/30 px-3 py-2 font-mono text-[11px] text-slate-400">
        {filename}
      </p>

      <Button className="mt-4 w-full" size="lg" icon="download" onClick={() => s.download(s.outputFormat, s.bitrate)}>
        Download {s.outputFormat.toUpperCase()}
      </Button>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button variant="outline" icon="copy" onClick={() => void s.copyLink()}>
          Copy link
        </Button>
        <Button variant="outline" icon="plus" onClick={() => void s.save()}>
          Save project
        </Button>
      </div>

      <Button variant="ghost" className="mt-3 w-full" icon="reset" onClick={s.reset}>
        Process another audio
      </Button>
    </div>
  );
}

// ---------------------------------------------------------------- A/B

function ABCompare() {
  const s = useStudio();
  const aRef = useRef<PlaybackEngine | null>(null);
  if (!aRef.current) aRef.current = new PlaybackEngine();
  const bRef = useRef<PlaybackEngine | null>(null);
  if (!bRef.current) bRef.current = new PlaybackEngine();
  const [side, setSide] = useState<"a" | "b">("a");
  const accent = s.effect?.accent ?? "#8b5cf6";

  const toggle = () => {
    const a = aRef.current!;
    const b = bRef.current!;
    if (side === "a") {
      b.seek(a.currentTime);
      a.pause();
      void b.play();
      setSide("b");
    } else {
      a.seek(b.currentTime);
      b.pause();
      void a.play();
      setSide("a");
    }
  };

  return (
    <section className={card}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-base font-semibold text-white">Before / After comparison</h3>
        <Button icon="sparkle" variant="outline" onClick={toggle}>
          A/B Compare
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Player buffer={s.originalBuffer!} engine={aRef.current} label="A · Original" accent="#94a3b8" />
        <Player buffer={s.processedBuffer!} engine={bRef.current} label={`B · ${s.effect?.name ?? "Processed"}`} accent={accent} />
      </div>
    </section>
  );
}
