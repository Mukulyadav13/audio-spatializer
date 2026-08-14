import { StudioProvider, useStudio } from "./context/Studio";
import Studio from "./pages/Studio";
import Projects from "./pages/Projects";
import { getEffect } from "./audio/effects";
import { Icon } from "./components/ui";

const QUICK = ["8d", "16d", "3d", "lofi", "slowedreverb", "bassboost"];

export default function App() {
  return (
    <StudioProvider>
      <Shell />
    </StudioProvider>
  );
}

function Shell() {
  const { selectEffect } = useStudio();

  const scrollToStudio = () =>
    document.getElementById("studio")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="relative min-h-screen text-slate-200">
      {/* ambient background */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[#07070d]" />
        <div className="absolute -left-32 -top-32 h-[480px] w-[480px] rounded-full bg-violet-600/15 blur-[120px]" />
        <div className="absolute -right-40 top-1/4 h-[420px] w-[420px] rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-[380px] w-[380px] rounded-full bg-fuchsia-600/10 blur-[120px]" />
      </div>

      {/* header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-black/50 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <a href="#top" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-violet-500 to-cyan-500 shadow-lg shadow-violet-900/40">
              <Icon name="wave" className="h-5 w-5 text-white" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-white">
              Audio
              <span className="bg-linear-to-r from-violet-400 to-cyan-300 bg-clip-text text-transparent">
                Spatializer
              </span>
            </span>
          </a>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-400 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              18 effects · real DSP
            </span>
            <button
              onClick={scrollToStudio}
              className="rounded-xl bg-linear-to-br from-violet-500 to-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg shadow-violet-900/30 transition-transform hover:scale-[1.02]"
            >
              Start Processing
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="min-h-[70vh]">
        {/* hero */}
        <section className="mx-auto max-w-6xl px-4 pt-14 pb-10 text-center">
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-violet-300">
            <span className="h-1.5 w-1.5 rounded-full bg-violet-400" />
            Professional spatial audio, in your browser
          </div>
          <h1 className="mx-auto max-w-3xl font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl md:text-6xl">
            Transform Your Audio Into a{" "}
            <span className="bg-linear-to-r from-violet-400 via-fuchsia-300 to-cyan-300 bg-clip-text text-transparent">
              New Dimension
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-400">
            Create 8D, 16D, 32D, lofi, slowed + reverb and professional spatial audio experiences — in seconds.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {QUICK.map((id) => {
              const e = getEffect(id);
              if (!e) return null;
              return (
                <button
                  key={id}
                  onClick={() => {
                    selectEffect(id);
                    scrollToStudio();
                  }}
                  className="group flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-300 transition-all hover:-translate-y-0.5 hover:border-white/25 hover:text-white"
                  style={{ boxShadow: `inset 0 0 0 0 ${e.accent}00` }}
                >
                  <span>{e.icon}</span>
                  {e.name}
                </button>
              );
            })}
          </div>
        </section>

        {/* studio */}
        <section id="studio" className="scroll-mt-20 border-t border-white/10 bg-black/20">
          <Studio />
        </section>

        {/* saved projects */}
        <section className="border-t border-white/10">
          <Projects />
        </section>

        {/* about blurb */}
        <section className="border-t border-white/10">
          <div className="mx-auto max-w-4xl px-4 py-14 text-center">
            <h2 className="font-display text-2xl font-bold tracking-tight text-white">Why it sounds great</h2>
            <div className="mt-6 grid gap-4 text-left sm:grid-cols-3">
              {[
                { icon: "check", title: "Real DSP", text: "Genuine rotation, convolution reverb, HRTF spatialization and filters — never faked." },
                { icon: "check", title: "Clean output", text: "A transparent limiter and loudness normalization keep every effect clip-free and consistent." },
                { icon: "check", title: "Private by design", text: "Audio is processed locally in your browser and never uploaded to a server." },
              ].map((f) => (
                <div key={f.title} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <span className="mb-3 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                    <Icon name={f.icon as "check"} className="h-4 w-4" />
                  </span>
                  <h3 className="font-display text-sm font-semibold text-white">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-center text-xs text-slate-500 sm:flex-row">
          <span>AudioSpatializer — transform your audio into a new dimension.</span>
          <span>100% in-browser processing · MP3 128–320 kbps · lossless WAV</span>
        </div>
      </footer>
    </div>
  );
}
