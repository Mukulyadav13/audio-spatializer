import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { decodeFile, ensureRunning } from "../audio/context";
import { createDemoBuffer, processBuffer } from "../audio/engine";
import { defaultParams, getEffect, type EffectDef } from "../audio/effects";
import {
  buildFilename,
  copyBlobLink,
  downloadBlob,
  encodeAudio,
  MP3_BITRATES,
  type OutputFormat,
} from "../audio/encoder";
import { saveProject } from "../audio/storage";
import { Icon } from "../components/ui";

export type Status = "empty" | "ready" | "processing" | "done";

export type Toast = { id: number; type: "success" | "error" | "info"; message: string };

type StudioValue = {
  status: Status;
  loading: boolean;
  fileName: string;
  fileSize: number;
  fileFormat: string;
  duration: number;
  originalBuffer: AudioBuffer | null;
  processedBuffer: AudioBuffer | null;
  effectId: string | null;
  effect: EffectDef | null;
  params: Record<string, number>;
  progressLabel: string;
  progress: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  renderSpeed: number;
  outputFormat: OutputFormat;
  bitrate: number;
  bitrates: number[];
  toasts: Toast[];
  loadFile: (file: File) => Promise<void>;
  loadDemo: () => Promise<void>;
  selectEffect: (id: string) => void;
  setParam: (key: string, value: number) => void;
  applyPreset: (values: Record<string, number>) => void;
  process: () => Promise<void>;
  reset: () => void;
  setOutputFormat: (f: OutputFormat) => void;
  setBitrate: (k: number) => void;
  download: (format: OutputFormat, bitrate: number) => void;
  copyLink: () => Promise<void>;
  save: () => Promise<void>;
  pushToast: (type: Toast["type"], message: string) => void;
  dismissToast: (id: number) => void;
};

const StudioContext = createContext<StudioValue | null>(null);

const ACCEPTED = ["mp3", "wav", "flac", "m4a", "aac", "ogg"];
const MAX_SIZE = 150 * 1024 * 1024;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function StudioProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("empty");
  const [loading, setLoading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileSize, setFileSize] = useState(0);
  const [fileFormat, setFileFormat] = useState("");
  const [duration, setDuration] = useState(0);
  const [originalBuffer, setOriginalBuffer] = useState<AudioBuffer | null>(null);
  const [processedBuffer, setProcessedBuffer] = useState<AudioBuffer | null>(null);
  const [effectId, setEffectId] = useState<string | null>(null);
  const [params, setParams] = useState<Record<string, number>>({});
  const [progressLabel, setProgressLabel] = useState("");
  const [progress, setProgress] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [renderSpeed, setRenderSpeed] = useState(0);
  const [outputFormat, setOutputFormatState] = useState<OutputFormat>("mp3");
  const [bitrate, setBitrateState] = useState(256);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const idRef = useRef(0);

  const effect = effectId ? getEffect(effectId) ?? null : null;

  const pushToast = useCallback((type: Toast["type"], message: string) => {
    const id = ++idRef.current;
    setToasts((t) => [...t, { id, type, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const loadFile = useCallback(
    async (file: File) => {
      const ext = (file.name.split(".").pop() || "").toLowerCase();
      if (!ACCEPTED.includes(ext)) {
        pushToast("error", "Unsupported format. Use MP3, WAV, FLAC, M4A, AAC or OGG.");
        return;
      }
      if (file.size > MAX_SIZE) {
        pushToast("error", "That file is too large (max 150 MB).");
        return;
      }
      setLoading(true);
      try {
        const buffer = await decodeFile(file);
        setOriginalBuffer(buffer);
        setFileName(file.name);
        setFileSize(file.size);
        setFileFormat(ext.toUpperCase());
        setDuration(buffer.duration);
        setProcessedBuffer(null);
        setStatus("ready");
        pushToast("success", "Audio uploaded successfully");
      } catch {
        pushToast("error", "Couldn't decode that audio file. Try another format.");
      } finally {
        setLoading(false);
      }
    },
    [pushToast]
  );

  const loadDemo = useCallback(async () => {
    setLoading(true);
    try {
      await ensureRunning();
      const buffer = await createDemoBuffer();
      setOriginalBuffer(buffer);
      setFileName("demo-track");
      setFileSize(0);
      setFileFormat("DEMO");
      setDuration(buffer.duration);
      setProcessedBuffer(null);
      setStatus("ready");
      if (!effectId) {
        setEffectId("8d");
        setParams(defaultParams(getEffect("8d")!));
      }
      pushToast("success", "Demo track loaded");
    } catch {
      pushToast("error", "Couldn't generate the demo track.");
    } finally {
      setLoading(false);
    }
  }, [effectId, pushToast]);

  const selectEffect = useCallback(
    (id: string) => {
      const def = getEffect(id);
      if (!def) return;
      setEffectId(id);
      setParams(defaultParams(def));
      setProcessedBuffer(null);
      setStatus((s) => (s === "processing" ? s : "ready"));
    },
    []
  );

  const setParam = useCallback((key: string, value: number) => {
    setParams((p) => ({ ...p, [key]: value }));
    setProcessedBuffer(null);
    setStatus((s) => (s === "processing" ? s : "ready"));
  }, []);

  const applyPreset = useCallback((values: Record<string, number>) => {
    setParams((p) => ({ ...p, ...values }));
    setProcessedBuffer(null);
  }, []);

  const process = useCallback(async () => {
    if (!originalBuffer) {
      pushToast("error", "Upload an audio file first.");
      return;
    }
    if (!effectId) {
      pushToast("error", "Select an effect first.");
      return;
    }
    const def = getEffect(effectId)!;
    const startTime = performance.now();
    setStatus("processing");
    setProgress(0.01);
    setElapsedSeconds(0);
    setRemainingSeconds(0);
    setRenderSpeed(0);
    setProgressLabel(`Initializing ${def.name}...`);

    const handleProgress = (ratio: number, phase: string) => {
      setProgress(ratio);
      setProgressLabel(phase);
      const elapsed = (performance.now() - startTime) / 1000;
      setElapsedSeconds(elapsed);
      if (ratio > 0.03) {
        const totalEst = elapsed / ratio;
        const rem = Math.max(0, totalEst - elapsed);
        setRemainingSeconds(rem);
        if (originalBuffer.duration > 0) {
          const speed = (ratio * originalBuffer.duration) / Math.max(0.001, elapsed);
          setRenderSpeed(speed);
        }
      }
    };

    try {
      const out = await processBuffer(originalBuffer, effectId, params, handleProgress);
      setProcessedBuffer(out);
      setProgress(1);
      setRemainingSeconds(0);
      setStatus("done");
      pushToast("success", `${def.name} rendered successfully`);
    } catch {
      setStatus("ready");
      pushToast("error", "Processing failed — please try again.");
    }
  }, [originalBuffer, effectId, params, pushToast]);

  const reset = useCallback(() => {
    setStatus("empty");
    setOriginalBuffer(null);
    setProcessedBuffer(null);
    setFileName("");
    setFileSize(0);
    setFileFormat("");
    setDuration(0);
    setProgress(0);
  }, []);

  const download = useCallback(
    (format: OutputFormat, bitrateValue: number) => {
      if (!processedBuffer) return;
      pushToast("info", "Preparing download…");
      setTimeout(() => {
        const blob = encodeAudio(processedBuffer, format, bitrateValue);
        const name = buildFilename(fileName || "audio", effect?.slug ?? "processed", format);
        downloadBlob(blob, name);
        pushToast("success", "Download started");
      }, 60);
    },
    [processedBuffer, fileName, effect, pushToast]
  );

  const copyLink = useCallback(async () => {
    if (!processedBuffer) return;
    const blob = encodeAudio(processedBuffer, "mp3", 256);
    try {
      await copyBlobLink(blob);
      pushToast("success", "File link copied to clipboard");
    } catch {
      pushToast("error", "Couldn't copy the link.");
    }
  }, [processedBuffer, pushToast]);

  const save = useCallback(async () => {
    if (!processedBuffer || !effect) return;
    const blob = encodeAudio(processedBuffer, "mp3", 256);
    const id =
      typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      await saveProject({
        id,
        name: fileName || "audio",
        effectId: effect.id,
        effectName: effect.name,
        slug: effect.slug,
        createdAt: Date.now(),
        format: "mp3",
        blob,
      });
      pushToast("success", "Saved to My Projects");
    } catch {
      pushToast("error", "Couldn't save the project.");
    }
  }, [processedBuffer, effect, fileName, pushToast]);

  const value = useMemo<StudioValue>(
    () => ({
      status,
      loading,
      fileName,
      fileSize,
      fileFormat,
      duration,
      originalBuffer,
      processedBuffer,
      effectId,
      effect,
      params,
      progressLabel,
      progress,
      elapsedSeconds,
      remainingSeconds,
      renderSpeed,
      outputFormat,
      bitrate,
      bitrates: MP3_BITRATES,
      toasts,
      loadFile,
      loadDemo,
      selectEffect,
      setParam,
      applyPreset,
      process,
      reset,
      setOutputFormat: setOutputFormatState,
      setBitrate: setBitrateState,
      download,
      copyLink,
      save,
      pushToast,
      dismissToast,
    }),
    [
      status,
      loading,
      fileName,
      fileSize,
      fileFormat,
      duration,
      originalBuffer,
      processedBuffer,
      effectId,
      effect,
      params,
      progressLabel,
      progress,
      elapsedSeconds,
      remainingSeconds,
      renderSpeed,
      outputFormat,
      bitrate,
      toasts,
      loadFile,
      loadDemo,
      selectEffect,
      setParam,
      applyPreset,
      process,
      reset,
      download,
      copyLink,
      save,
      pushToast,
      dismissToast,
    ]
  );

  return (
    <StudioContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </StudioContext.Provider>
  );
}

function ToastViewport({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="toast-in pointer-events-auto flex items-start gap-3 rounded-xl border border-white/10 bg-slate-900/95 p-3.5 shadow-2xl shadow-black/50 backdrop-blur"
        >
          <span
            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
              t.type === "success"
                ? "bg-emerald-500/20 text-emerald-400"
                : t.type === "error"
                  ? "bg-red-500/20 text-red-400"
                  : "bg-sky-500/20 text-sky-400"
            }`}
          >
            <Icon name={t.type === "success" ? "check" : t.type === "error" ? "close" : "sparkle"} className="h-3 w-3" />
          </span>
          <p className="flex-1 text-sm text-slate-200">{t.message}</p>
          <button type="button" onClick={() => onDismiss(t.id)} className="text-slate-500 hover:text-white">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function useStudio(): StudioValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error("useStudio must be used within StudioProvider");
  return ctx;
}
