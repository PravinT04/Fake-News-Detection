import { db } from "@/db";
import { analyses } from "@/db/schema";
import { desc } from "drizzle-orm";
import Analyzer, { type AnalysisRow } from "./Analyzer";
import LiveNews from "./LiveNews";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let recent: AnalysisRow[] = [];
  try {
    const rows = await db
      .select()
      .from(analyses)
      .orderBy(desc(analyses.createdAt))
      .limit(8);
    recent = rows.map((r) => ({
      id: r.id,
      title: r.title,
      content: r.content,
      source: r.source,
      verdict: (r.verdict === "real" || r.verdict === "suspicious" || r.verdict === "fake"
        ? r.verdict
        : "suspicious") as AnalysisRow["verdict"],
      credibilityScore: r.credibilityScore,
      signals: (r.signals ?? []) as AnalysisRow["signals"],
      stats: (r.stats ?? {
        wordCount: 0,
        sentenceCount: 0,
        avgWordsPerSentence: 0,
        capsRatio: 0,
        exclamationCount: 0,
        questionCount: 0,
        uniqueWordRatio: 0,
        longestAllCapsStreak: 0,
      }) as AnalysisRow["stats"],
      createdAt:
        r.createdAt instanceof Date ? r.createdAt.toISOString() : String(r.createdAt),
    }));
  } catch {
    // table may not exist yet
  }

  return (
    <main className="relative overflow-hidden">
      {/* Animated background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-40 -left-40 h-[500px] w-[500px] rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="absolute top-1/3 -right-32 h-[600px] w-[600px] rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-[400px] w-[400px] rounded-full bg-indigo-500/20 blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
      </div>

      {/* Header */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-cyan-400 to-fuchsia-500 shadow-lg shadow-cyan-500/30">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5 text-slate-950"
              strokeWidth="2.5"
              stroke="currentColor"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight">TruthLens</h1>
            <p className="text-xs text-slate-400">Fake-news signal detector</p>
          </div>
        </div>
        <nav className="hidden gap-6 text-sm text-slate-300 sm:flex">
          <a href="#analyzer" className="hover:text-white">Analyzer</a>
          <a href="#live-news" className="hover:text-white">Live News</a>
          <a href="#how" className="hover:text-white">How it works</a>
          <a href="#history" className="hover:text-white">History</a>
        </nav>
      </header>

      {/* Hero */}
      <section className="mx-auto w-full max-w-6xl px-6 pt-10 pb-14 text-center sm:pt-16">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-slate-300 backdrop-blur">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          Live news feed · auto-scored every 5 minutes
        </span>
        <h2 className="mt-6 bg-gradient-to-br from-white via-slate-200 to-slate-400 bg-clip-text text-4xl font-bold leading-[1.05] tracking-tight text-transparent sm:text-6xl">
          Spot misinformation
          <br />
          <span className="bg-gradient-to-r from-cyan-300 via-sky-300 to-fuchsia-300 bg-clip-text text-transparent">
            before it spreads.
          </span>
        </h2>
        <p className="mx-auto mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
          Paste any headline, article, or social-media post. TruthLens scans for{" "}
          <span className="text-cyan-300">sensational language</span>,{" "}
          <span className="text-fuchsia-300">clickbait patterns</span>, source
          reputation, and structural red flags to give you a credibility score
          in seconds.
        </p>
      </section>

      {/* Analyzer */}
      <section id="analyzer" className="mx-auto w-full max-w-6xl px-6 pb-20">
        <Analyzer initialHistory={recent} />
      </section>

      {/* Live News */}
      <section className="mx-auto w-full max-w-6xl px-6 pb-20">
        <LiveNews />
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto w-full max-w-6xl px-6 pb-20">
        <h3 className="text-2xl font-bold tracking-tight sm:text-3xl">
          How TruthLens scores an article
        </h3>
        <p className="mt-2 max-w-2xl text-slate-400">
          TruthLens combines linguistic heuristics with a source-reputation
          lookup. It is a decision-support tool — not a verdict of truth.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: "Sensational vocabulary",
              body: "Counts emotionally loaded words like 'shocking', 'destroyed', or 'bombshell'. Their presence usually lowers credibility.",
              color: "from-rose-400 to-pink-500",
            },
            {
              title: "Clickbait patterns",
              body: "Detects phrases such as 'you won't believe' or 'they don't want you to know' that trade nuance for engagement.",
              color: "from-fuchsia-400 to-purple-500",
            },
            {
              title: "Conspiracy markers",
              body: "Flags vocabulary commonly used in conspiracy narratives — 'deep state', 'false flag', 'plandemic'.",
              color: "from-amber-400 to-orange-500",
            },
            {
              title: "Source reputation",
              body: "Cross-references the supplied URL or outlet name against curated lists of reputable and low-trust publishers.",
              color: "from-emerald-400 to-cyan-500",
            },
            {
              title: "Evidence signals",
              body: "Rewards mentions of studies, peer review, official statements, and attribution language used in real journalism.",
              color: "from-cyan-400 to-sky-500",
            },
            {
              title: "Structural red flags",
              body: "Excessive ALL-CAPS, exclamation marks, very short bodies and shouty headlines all reduce the score.",
              color: "from-indigo-400 to-blue-500",
            },
          ].map((c) => (
            <div
              key={c.title}
              className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur transition hover:border-white/20 hover:bg-white/[0.06]"
            >
              <div
                className={`mb-4 inline-block h-2 w-10 rounded-full bg-gradient-to-r ${c.color}`}
              />
              <h4 className="text-base font-semibold text-white">{c.title}</h4>
              <p className="mt-2 text-sm text-slate-400">{c.body}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-white/5 px-6 py-8 text-center text-xs text-slate-500">
        TruthLens · Built with Next.js, Drizzle, and PostgreSQL ·{" "}
        Always cross-check with primary sources.
      </footer>
    </main>
  );
}
