export type ParamDef = {
  key: string;
  label: string;
  min: number;
  max: number;
  step?: number;
  default: number;
  unit?: string;
  advanced?: boolean;
};

export type EffectCategory = "spatial" | "mood" | "enhance";

export type EffectDef = {
  id: string;
  name: string;
  category: EffectCategory;
  icon: string;
  description: string;
  accent: string;
  slug: string;
  params: ParamDef[];
  presets?: { name: string; values: Record<string, number> }[];
};

export const CATEGORY_META: Record<
  EffectCategory,
  { label: string; blurb: string; accent: string }
> = {
  spatial: {
    label: "Spatial Effects",
    blurb: "Rotating, 3D and wide-field listening experiences.",
    accent: "#8b5cf6",
  },
  mood: {
    label: "Mood & Music Effects",
    blurb: "Lofi, slowed, reverbed and speed-shifted moods.",
    accent: "#f472b6",
  },
  enhance: {
    label: "Audio Enhancement",
    blurb: "Tone shaping, voice clarity and frequency sculpting.",
    accent: "#22d3ee",
  },
};

export const EFFECTS: EffectDef[] = [
  // ---------------- SPATIAL ----------------
  {
    id: "8d",
    name: "8D Audio",
    category: "spatial",
    icon: "🎧",
    description: "Audio that circles around your head for an immersive, moving soundstage.",
    accent: "#a78bfa",
    slug: "8d-audio",
    params: [
      { key: "rotation", label: "Rotation", min: 0.02, max: 0.5, step: 0.01, default: 0.12, unit: "Hz" },
      { key: "width", label: "Width", min: 0, max: 1, step: 0.01, default: 0.85 },
      { key: "depth", label: "Depth", min: 0, max: 1, step: 0.01, default: 0.35, advanced: true },
      { key: "reverb", label: "Reverb", min: 0, max: 1, step: 0.01, default: 0.3, advanced: true },
      { key: "stereo", label: "Stereo Width", min: 0, max: 2, step: 0.01, default: 1.2, advanced: true },
    ],
    presets: [
      { name: "Gentle", values: { rotation: 0.06, width: 0.7, depth: 0.25, reverb: 0.25, stereo: 1.1 } },
      { name: "Classic", values: { rotation: 0.12, width: 0.85, depth: 0.35, reverb: 0.3, stereo: 1.2 } },
      { name: "Extreme", values: { rotation: 0.35, width: 1, depth: 0.6, reverb: 0.5, stereo: 1.6 } },
    ],
  },
  {
    id: "16d",
    name: "16D Audio",
    category: "spatial",
    icon: "🌐",
    description: "Two counter-rotating layers with deeper space for a richer, wider field.",
    accent: "#818cf8",
    slug: "16d-audio",
    params: [
      { key: "rotation", label: "Rotation", min: 0.02, max: 0.5, step: 0.01, default: 0.08, unit: "Hz" },
      { key: "width", label: "Width", min: 0, max: 1, step: 0.01, default: 1 },
      { key: "depth", label: "Depth", min: 0, max: 1, step: 0.01, default: 0.5, advanced: true },
      { key: "reverb", label: "Reverb", min: 0, max: 1, step: 0.01, default: 0.45, advanced: true },
      { key: "stereo", label: "Stereo Width", min: 0, max: 2, step: 0.01, default: 1.4, advanced: true },
    ],
  },
  {
    id: "32d",
    name: "32D Audio",
    category: "spatial",
    icon: "🪐",
    description: "Three orbiting voices, heavy ambience and wide stereo — the full 32D treatment.",
    accent: "#6366f1",
    slug: "32d-audio",
    params: [
      { key: "rotation", label: "Rotation", min: 0.02, max: 0.5, step: 0.01, default: 0.1, unit: "Hz" },
      { key: "width", label: "Width", min: 0, max: 1, step: 0.01, default: 1 },
      { key: "depth", label: "Depth", min: 0, max: 1, step: 0.01, default: 0.65, advanced: true },
      { key: "reverb", label: "Reverb", min: 0, max: 1, step: 0.01, default: 0.6, advanced: true },
      { key: "stereo", label: "Stereo Width", min: 0, max: 2, step: 0.01, default: 1.7, advanced: true },
    ],
  },
  {
    id: "3d",
    name: "3D Spatial",
    category: "spatial",
    icon: "🧭",
    description: "True HRTF binaural spatialization — the sound orbits you in three dimensions.",
    accent: "#7c3aed",
    slug: "3d-spatial",
    params: [
      { key: "rotation", label: "Rotation", min: 0.02, max: 0.5, step: 0.01, default: 0.1, unit: "Hz" },
      { key: "depth", label: "Elevation", min: 0, max: 1, step: 0.01, default: 0.7 },
      { key: "width", label: "Radius", min: 0, max: 2, step: 0.01, default: 1, advanced: true },
      { key: "reverb", label: "Reverb", min: 0, max: 1, step: 0.01, default: 0.35, advanced: true },
    ],
  },
  {
    id: "stereowide",
    name: "Stereo Wide",
    category: "spatial",
    icon: "↔️",
    description: "Mid/side widening with a Haas spread for a huge, open stereo image.",
    accent: "#6d28d9",
    slug: "stereo-wide",
    params: [
      { key: "width", label: "Width", min: 0, max: 2, step: 0.01, default: 1.6 },
      { key: "delay", label: "Spread", min: 0, max: 24, step: 0.5, default: 8, unit: "ms", advanced: true },
    ],
  },

  // ---------------- MOOD ----------------
  {
    id: "lofi",
    name: "Lofi",
    category: "mood",
    icon: "📼",
    description: "Vinyl warmth, tape hiss, gentle saturation and a mellow low-pass veil.",
    accent: "#f59e0b",
    slug: "lofi",
    params: [
      { key: "saturation", label: "Saturation", min: 0, max: 1, step: 0.01, default: 0.5 },
      { key: "lowpass", label: "Low-pass", min: 1000, max: 9000, step: 50, default: 4200, unit: "Hz" },
      { key: "noise", label: "Noise", min: 0, max: 1, step: 0.01, default: 0.35, advanced: true },
      { key: "bitcrush", label: "Bit Crush", min: 0, max: 1, step: 0.01, default: 0.3, advanced: true },
      { key: "reverb", label: "Reverb", min: 0, max: 1, step: 0.01, default: 0.2, advanced: true },
      { key: "warmth", label: "Warmth", min: 0, max: 1, step: 0.01, default: 0.5, advanced: true },
    ],
  },
  {
    id: "slowed",
    name: "Slowed",
    category: "mood",
    icon: "🐌",
    description: "A dreamy, pitch-downed slow-down for that late-night vibe.",
    accent: "#8b5cf6",
    slug: "slowed",
    params: [
      { key: "speed", label: "Speed", min: 0.5, max: 0.95, step: 0.01, default: 0.8, unit: "x" },
      { key: "pitch", label: "Pitch", min: -6, max: 6, step: 0.5, default: 0, unit: "st", advanced: true },
    ],
  },
  {
    id: "slowedreverb",
    name: "Slowed + Reverb",
    category: "mood",
    icon: "🌌",
    description: "The classic slowed-and-reverbed treatment — big, soft and cinematic.",
    accent: "#a855f7",
    slug: "slowed-reverb",
    params: [
      { key: "speed", label: "Speed", min: 0.5, max: 0.95, step: 0.01, default: 0.8, unit: "x" },
      { key: "reverb", label: "Reverb", min: 0, max: 1, step: 0.01, default: 0.55 },
      { key: "pitch", label: "Pitch", min: -6, max: 6, step: 0.5, default: 0, unit: "st", advanced: true },
      { key: "decay", label: "Decay", min: 0.5, max: 8, step: 0.1, default: 3.5, unit: "s", advanced: true },
      { key: "wet", label: "Wet / Dry", min: 0, max: 1, step: 0.01, default: 0.45, advanced: true },
    ],
  },
  {
    id: "reverb",
    name: "Reverb",
    category: "mood",
    icon: "🌀",
    description: "Rich convolution hall reverb with adjustable tail and mix.",
    accent: "#c084fc",
    slug: "reverb",
    params: [
      { key: "amount", label: "Amount", min: 0, max: 1, step: 0.01, default: 0.45 },
      { key: "decay", label: "Decay", min: 0.5, max: 8, step: 0.1, default: 3, unit: "s", advanced: true },
      { key: "wet", label: "Wet / Dry", min: 0, max: 1, step: 0.01, default: 0.4, advanced: true },
    ],
  },
  {
    id: "nightcore",
    name: "Nightcore",
    category: "mood",
    icon: "🌙",
    description: "Bright, energetic speed-up with a sparkling top-end boost.",
    accent: "#ec4899",
    slug: "nightcore",
    params: [
      { key: "speed", label: "Speed", min: 1.1, max: 1.5, step: 0.01, default: 1.25, unit: "x" },
      { key: "treble", label: "Treble", min: 0, max: 8, step: 0.5, default: 3, unit: "dB", advanced: true },
      { key: "pitch", label: "Pitch", min: 0, max: 12, step: 0.5, default: 0, unit: "st", advanced: true },
    ],
  },
  {
    id: "speedup",
    name: "Speed Up",
    category: "mood",
    icon: "⚡",
    description: "A clean, punchy speed increase for quick listens and edits.",
    accent: "#f43f5e",
    slug: "speed-up",
    params: [
      { key: "speed", label: "Speed", min: 1.1, max: 2, step: 0.01, default: 1.5, unit: "x" },
      { key: "pitch", label: "Pitch", min: -12, max: 12, step: 0.5, default: 0, unit: "st", advanced: true },
    ],
  },
  {
    id: "echo",
    name: "Echo",
    category: "mood",
    icon: "🔁",
    description: "Rhythmic, tempo-friendly repeats with feedback and tone control.",
    accent: "#38bdf8",
    slug: "echo",
    params: [
      { key: "amount", label: "Amount", min: 0, max: 1, step: 0.01, default: 0.4 },
      { key: "time", label: "Delay", min: 80, max: 800, step: 10, default: 320, unit: "ms" },
      { key: "feedback", label: "Feedback", min: 0, max: 0.85, step: 0.01, default: 0.45, advanced: true },
      { key: "wet", label: "Wet / Dry", min: 0, max: 1, step: 0.01, default: 0.5, advanced: true },
    ],
  },
  {
    id: "pitchshift",
    name: "Pitch Shift",
    category: "mood",
    icon: "🎚️",
    description: "Re-pitch the whole track up or down while keeping its length.",
    accent: "#2dd4bf",
    slug: "pitch-shift",
    params: [
      { key: "semitones", label: "Pitch", min: -12, max: 12, step: 1, default: 3, unit: "st" },
    ],
  },

  // ---------------- ENHANCE ----------------
  {
    id: "bassboost",
    name: "Bass Boost",
    category: "enhance",
    icon: "🔉",
    description: "Punchy low-shelf boost that thickens the low end without mud.",
    accent: "#f97316",
    slug: "bass-boost",
    params: [
      { key: "bass", label: "Bass", min: 0, max: 12, step: 0.5, default: 8, unit: "dB" },
      { key: "freq", label: "Frequency", min: 60, max: 250, step: 5, default: 100, unit: "Hz", advanced: true },
    ],
  },
  {
    id: "deepbass",
    name: "Deep Bass",
    category: "enhance",
    icon: "🔊",
    description: "Sub-bass enhancement with generated harmonic sub energy.",
    accent: "#ea580c",
    slug: "deep-bass",
    params: [
      { key: "bass", label: "Bass", min: 0, max: 15, step: 0.5, default: 10, unit: "dB" },
      { key: "sub", label: "Sub", min: 0, max: 1, step: 0.01, default: 0.6, advanced: true },
    ],
  },
  {
    id: "clearvoice",
    name: "Clear Voice",
    category: "enhance",
    icon: "🎙️",
    description: "Presence and clarity shaping that pulls vocals and dialogue forward.",
    accent: "#10b981",
    slug: "clear-voice",
    params: [
      { key: "presence", label: "Presence", min: -6, max: 12, step: 0.5, default: 4, unit: "dB" },
      { key: "clarity", label: "Clarity", min: 0, max: 8, step: 0.5, default: 3, unit: "dB" },
      { key: "compression", label: "Compression", min: 0, max: 1, step: 0.01, default: 0.5, advanced: true },
      { key: "air", label: "Air", min: 0, max: 8, step: 0.5, default: 2, unit: "dB", advanced: true },
    ],
  },
  {
    id: "vocalboost",
    name: "Vocal Boost",
    category: "enhance",
    icon: "🗣️",
    description: "Targeted mid-range lift that makes vocals cut through the mix.",
    accent: "#34d399",
    slug: "vocal-boost",
    params: [
      { key: "boost", label: "Boost", min: 0, max: 12, step: 0.5, default: 6, unit: "dB" },
      { key: "freq", label: "Frequency", min: 1000, max: 4000, step: 50, default: 2200, unit: "Hz", advanced: true },
    ],
  },
  {
    id: "trebleboost",
    name: "Treble Boost",
    category: "enhance",
    icon: "✨",
    description: "Airy high-shelf lift for brightness, detail and shimmer.",
    accent: "#facc15",
    slug: "treble-boost",
    params: [
      { key: "treble", label: "Treble", min: 0, max: 12, step: 0.5, default: 7, unit: "dB" },
      { key: "freq", label: "Frequency", min: 4000, max: 14000, step: 100, default: 8000, unit: "Hz", advanced: true },
    ],
  },
];

export function getEffect(id: string): EffectDef | undefined {
  return EFFECTS.find((e) => e.id === id);
}

export function defaultParams(effect: EffectDef): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of effect.params) out[p.key] = p.default;
  return out;
}

export function effectsByCategory(category: EffectCategory): EffectDef[] {
  return EFFECTS.filter((e) => e.category === category);
}
