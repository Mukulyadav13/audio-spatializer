import { useState } from "react";
import { CATEGORY_META, type EffectDef } from "../audio/effects";
import { cn } from "../utils/cn";
import { Icon, Knob } from "./ui";

export function EffectCard({
  def,
  active,
  onClick,
}: {
  def: EffectDef;
  active?: boolean;
  onClick: () => void;
}) {
  const meta = CATEGORY_META[def.category];
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex flex-col items-start gap-3 rounded-2xl border bg-white/[0.03] p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/[0.06]",
        active ? "border-white/30 bg-white/[0.06]" : "border-white/10 hover:border-white/20"
      )}
      style={active ? { boxShadow: `0 0 0 1px ${def.accent}, 0 12px 40px -16px ${def.accent}` } : undefined}
    >
      <div className="flex w-full items-start justify-between">
        <span
          className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl"
          style={{ backgroundColor: `${def.accent}1f`, boxShadow: `inset 0 0 0 1px ${def.accent}44` }}
        >
          {def.icon}
        </span>
        <span
          className="rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: meta.accent, backgroundColor: `${meta.accent}18` }}
        >
          {meta.label.split(" ")[0]}
        </span>
      </div>
      <div>
        <h3 className="font-display text-base font-semibold tracking-tight text-white">{def.name}</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">{def.description}</p>
      </div>
      <span
        className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium transition-colors"
        style={{ color: def.accent }}
      >
        Use effect
        <Icon name="arrowRight" className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
      </span>
    </button>
  );
}

export function EffectControls({
  def,
  params,
  onChange,
  onPreset,
}: {
  def: EffectDef;
  params: Record<string, number>;
  onChange: (key: string, value: number) => void;
  onPreset: (values: Record<string, number>) => void;
}) {
  const [open, setOpen] = useState(false);
  const basic = def.params.filter((p) => !p.advanced);
  const advanced = def.params.filter((p) => p.advanced);

  return (
    <div className="space-y-5">
      {def.presets && def.presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Presets</span>
          {def.presets.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => onPreset(p.values)}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-white/25 hover:text-white"
            >
              {p.name}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {basic.map((p) => (
          <Knob
            key={p.key}
            label={p.label}
            value={params[p.key] ?? p.default}
            min={p.min}
            max={p.max}
            defaultValue={p.default}
            onChange={(v) => onChange(p.key, v)}
            unit={p.unit}
            color={def.accent}
          />
        ))}
      </div>

      {advanced.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-black/20">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="flex w-full items-center justify-between px-4 py-3 text-sm font-medium text-slate-300"
          >
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
              Advanced Settings
            </span>
            <Icon
              name="chevronDown"
              className={cn("h-4 w-4 text-slate-500 transition-transform", open && "rotate-180")}
            />
          </button>
          {open && (
            <div className="grid grid-cols-3 gap-2 border-t border-white/10 p-4 sm:grid-cols-4">
              {advanced.map((p) => (
                <Knob
                  key={p.key}
                  label={p.label}
                  value={params[p.key] ?? p.default}
                  min={p.min}
                  max={p.max}
                  defaultValue={p.default}
                  onChange={(v) => onChange(p.key, v)}
                  unit={p.unit}
                  color={def.accent}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
