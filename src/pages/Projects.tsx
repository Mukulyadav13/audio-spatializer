import { useEffect, useMemo, useState } from "react";
import { clearProjects, deleteProject, listProjects, type SavedProject } from "../audio/storage";
import { getEffect } from "../audio/effects";
import { formatBytes } from "../lib/utils";
import { Button, Icon } from "../components/ui";

export default function Projects() {
  const [projects, setProjects] = useState<SavedProject[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = () => {
    listProjects()
      .then(setProjects)
      .catch(() => setProjects([]))
      .finally(() => setLoaded(true));
  };

  useEffect(refresh, []);

  const urls = useMemo(() => projects.map((p) => URL.createObjectURL(p.blob)), [projects]);

  useEffect(() => {
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [urls]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-white">Saved projects</h2>
          <p className="mt-1 text-sm text-slate-400">Your processed audio, stored on this device only.</p>
        </div>
        {projects.length > 0 && (
          <Button
            variant="danger"
            size="sm"
            icon="trash"
            onClick={() => {
              void clearProjects().then(refresh);
            }}
          >
            Clear all
          </Button>
        )}
      </div>

      {!loaded ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 px-6 py-10 text-center">
          <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
            <Icon name="music" className="h-5 w-5" />
          </span>
          <p className="text-sm text-slate-400">
            No saved projects yet — process some audio and hit “Save project” to keep it here.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p, i) => {
            const def = getEffect(p.effectId);
            const accent = def?.accent ?? "#8b5cf6";
            return (
              <div key={p.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                    style={{ backgroundColor: `${accent}1f` }}
                  >
                    {def?.icon ?? "🎵"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-display text-sm font-semibold text-white">{p.name}</h3>
                    <p className="text-xs" style={{ color: accent }}>
                      {p.effectName}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {p.format.toUpperCase()} · {formatBytes(p.blob.size)} ·{" "}
                      {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <audio controls src={urls[i]} className="mt-3 w-full" style={{ height: 40 }} />
                <div className="mt-3 flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    icon="download"
                    onClick={() => {
                      const a = document.createElement("a");
                      a.href = urls[i];
                      a.download = `${p.name}-${p.slug}.mp3`;
                      a.click();
                    }}
                  >
                    Download
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon="trash"
                    onClick={() => {
                      void deleteProject(p.id).then(refresh);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
