import { useRef, useState } from "react";
import { cn } from "../utils/cn";
import { formatParamValue } from "../lib/utils";

// ---------------------------------------------------------------- icons

export type IconName =
  | "play"
  | "pause"
  | "stop"
  | "upload"
  | "download"
  | "copy"
  | "trash"
  | "check"
  | "sparkle"
  | "arrowRight"
  | "close"
  | "volume"
  | "music"
  | "wave"
  | "headphones"
  | "reset"
  | "link"
  | "menu"
  | "chevronDown"
  | "mail"
  | "user"
  | "plus"
  | "zap";

const ICONS: Record<IconName, React.ReactNode> = {
  play: <path d="M8 5v14l11-7z" fill="currentColor" stroke="none" />,
  pause: <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" stroke="none" />,
  stop: <rect x="6" y="6" width="12" height="12" rx="1.5" fill="currentColor" stroke="none" />,
  upload: (
    <>
      <path d="M12 16V4m0 0 4 4m-4-4-4 4" />
      <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
    </>
  ),
  download: (
    <>
      <path d="M12 4v12m0 0 4-4m-4 4-4-4" />
      <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
    </>
  ),
  copy: (
    <>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </>
  ),
  trash: (
    <>
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
    </>
  ),
  check: <path d="M20 6 9 17l-5-5" />,
  sparkle: <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />,
  arrowRight: <path d="M5 12h14m-6-6 6 6-6 6" />,
  close: <path d="M18 6 6 18M6 6l12 12" />,
  volume: (
    <>
      <path d="M11 5 6 9H3v6h3l5 4z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
    </>
  ),
  music: (
    <>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </>
  ),
  wave: <path d="M2 12h2m2-5v10m3-14v18m3-13v8m3-11v14m3-8v4m2-1h2" />,
  headphones: (
    <path d="M4 14v-2a8 8 0 0 1 16 0v2m-16 0a3 3 0 0 0-3 3v1a3 3 0 0 0 3 3h1v-7H4zm16 0h-1v7h1a3 3 0 0 0 3-3v-1a3 3 0 0 0-3-3z" />
  ),
  reset: <path d="M3 12a9 9 0 1 0 3-6.7M3 4v4h4" />,
  link: (
    <>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </>
  ),
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  mail: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  zap: <path d="M13 2 3 14h7l-1 8 10-12h-7l1-8z" />,
};

export function Icon({
  name,
  className,
  strokeWidth = 2,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn("h-5 w-5", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {ICONS[name]}
    </svg>
  );
}

// ---------------------------------------------------------------- button

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline" | "ghost" | "subtle" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: IconName;
};

export function Button({
  variant = "primary",
  size = "md",
  icon,
  className,
  children,
  ...rest
}: ButtonProps) {
  const sizes = {
    sm: "px-3 py-1.5 text-xs gap-1.5",
    md: "px-4 py-2.5 text-sm gap-2",
    lg: "px-6 py-3 text-base gap-2.5",
  };
  const variants = {
    primary:
      "bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-900/30 hover:from-violet-400 hover:to-indigo-500",
    outline: "border border-white/15 text-slate-200 hover:bg-white/10",
    ghost: "text-slate-300 hover:bg-white/5 hover:text-white",
    subtle: "bg-white/10 text-white hover:bg-white/15",
    danger: "bg-red-500/15 text-red-300 border border-red-500/30 hover:bg-red-500/25",
  };
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-xl font-medium transition-all duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40",
        sizes[size],
        variants[variant],
        className
      )}
      {...rest}
    >
      {icon && <Icon name={icon} className="h-4 w-4" />}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- knob

export function Knob({
  label,
  value,
  min,
  max,
  defaultValue,
  onChange,
  unit,
  color = "#a78bfa",
  size = 54,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  defaultValue: number;
  onChange: (v: number) => void;
  unit?: string;
  color?: string;
  size?: number;
}) {
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ startY: number; startValue: number } | null>(null);
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const frac = clamp((value - min) / (max - min));

  const cx = 50;
  const cy = 50;
  const r = 37;
  const a0 = 135;
  const a1 = 135 + 270 * frac;
  const p0 = { x: cx + r * Math.cos((a0 * Math.PI) / 180), y: cy + r * Math.sin((a0 * Math.PI) / 180) };
  const p1 = { x: cx + r * Math.cos((a1 * Math.PI) / 180), y: cy + r * Math.sin((a1 * Math.PI) / 180) };
  const pEnd = { x: cx + r * Math.cos((405 * Math.PI) / 180), y: cy + r * Math.sin((405 * Math.PI) / 180) };
  const large = 270 * frac > 180 ? 1 : 0;
  const arc = `M ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} 1 ${p1.x} ${p1.y}`;
  const track = `M ${p0.x} ${p0.y} A ${r} ${r} 0 1 1 ${pEnd.x} ${pEnd.y}`;
  const pp = {
    x: cx + (r - 10) * Math.cos((a1 * Math.PI) / 180),
    y: cy + (r - 10) * Math.sin((a1 * Math.PI) / 180),
  };

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startY: e.clientY, startValue: value };
    setDragging(true);
  };
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    const dy = drag.current.startY - e.clientY;
    onChange(clamp(drag.current.startValue + (dy / 150) * (max - min)));
  };
  const up = () => {
    drag.current = null;
    setDragging(false);
  };

  return (
    <div className="flex select-none flex-col items-center gap-1" style={{ width: size + 16 }}>
      <div
        className="relative cursor-ns-resize touch-none"
        style={{ width: size, height: size }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onDoubleClick={() => onChange(defaultValue)}
        title={`${label} — double-click to reset`}
      >
        <svg width={size} height={size} viewBox="0 0 100 100" className="block">
          <path d={track} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" strokeLinecap="round" />
          <path
            d={arc}
            fill="none"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
            style={{ filter: dragging ? `drop-shadow(0 0 5px ${color})` : undefined }}
          />
          <line x1={cx} y1={cy} x2={pp.x} y2={pp.y} stroke={color} strokeWidth="3" strokeLinecap="round" />
          <circle cx={cx} cy={cy} r="5" fill="#0a0a12" stroke={color} strokeWidth="2.5" />
        </svg>
      </div>
      <div className="text-center text-[10px] font-medium uppercase leading-tight tracking-wider text-slate-400">{label}</div>
      <div className="text-center font-mono text-[11px] leading-tight tabular-nums text-slate-200">
        {formatParamValue(value, unit)}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- slider

export function Slider({
  value,
  min,
  max,
  onChange,
  color = "#8b5cf6",
  className,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  color?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const frac = (value - min) / (max - min);
  const setFrom = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    onChange(min + f * (max - min));
  };
  return (
    <div
      ref={ref}
      className={cn("relative h-6 w-full cursor-pointer touch-none", className)}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        setFrom(e.clientX);
      }}
      onPointerMove={(e) => dragging.current && setFrom(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
    >
      <div className="absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded-full bg-white/10" />
      <div
        className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full"
        style={{ width: `${frac * 100}%`, backgroundColor: color, boxShadow: `0 0 10px ${color}66` }}
      />
      <div
        className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-white shadow-md"
        style={{ left: `${frac * 100}%`, borderColor: color }}
      />
    </div>
  );
}

// ---------------------------------------------------------------- toggle

export function Toggle({ on, onChange, color = "#8b5cf6" }: { on: boolean; onChange: () => void; color?: string }) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={on}
      className="relative h-6 w-11 shrink-0 rounded-full border transition-colors"
      style={{
        backgroundColor: on ? color : "rgba(255,255,255,0.06)",
        borderColor: on ? color : "rgba(255,255,255,0.14)",
        boxShadow: on ? `0 0 12px ${color}55` : "none",
      }}
    >
      <span
        className="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all"
        style={{ left: on ? "22px" : "2px" }}
      />
    </button>
  );
}

// ---------------------------------------------------------------- segmented

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  color = "#8b5cf6",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  color?: string;
}) {
  return (
    <div className="inline-flex rounded-xl border border-white/10 bg-black/30 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-lg px-3 py-1.5 text-xs font-medium transition-colors",
            value === o.value ? "text-white" : "text-slate-400 hover:text-slate-200"
          )}
          style={value === o.value ? { backgroundColor: color, boxShadow: `0 0 14px ${color}44` } : undefined}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
