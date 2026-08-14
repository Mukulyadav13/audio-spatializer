export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${value.toFixed(value >= 100 || i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function slugify(name: string): string {
  return name
    .replace(/\.[^/.]+$/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "audio";
}

export function formatParamValue(value: number, unit?: string): string {
  if (unit === "%") return `${Math.round(value * 100)}%`;
  if (unit === "Hz") return value < 10 ? `${value.toFixed(1)} Hz` : `${Math.round(value)} Hz`;
  if (unit === "dB") return `${value > 0 ? "+" : ""}${value.toFixed(1)} dB`;
  if (unit === "ms") return `${Math.round(value)} ms`;
  if (unit === "s") return `${value.toFixed(1)} s`;
  if (unit === "st") return `${value > 0 ? "+" : ""}${value.toFixed(0)} st`;
  if (unit === "x") return `${value.toFixed(2)}×`;
  return `${value.toFixed(2)}`;
}
