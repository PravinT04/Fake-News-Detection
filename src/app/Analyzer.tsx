"use client";

import { useEffect, useState } from "react";

type Severity = "positive" | "info" | "warning" | "danger";

interface Signal {
  label: string;
  detail: string;
  severity: Severity;
  weight: number;
}

interface Stats {
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  capsRatio: number;
  exclamationCount: number;
  questionCount: number;
  uniqueWordRatio: number;
  longestAllCapsStreak: number;
}

export interface AnalysisRow {
  id: number;
  title: string;
  content: string;
  source: string | null;
  verdict: "real" | "suspicious" | "fake";
  credibilityScore: number;
  signals: Signal[];
  stats: Stats;
  createdAt: string;
  summary?: string;
}

const EXAMPLES = [
  {
    label: "🚨 Tabloid",
    title: "SHOCKING: Doctors HATE this one weird trick that destroyed Big Pharma!!!",
    content:
      "You WON'T BELIEVE what happened next! A SECRET cure they don't want you to know about has been EXPOSED. Wake up sheeple — the deep state and big pharma have been hiding this miracle remedy for DECADES. Do your own research before mainstream media censors this BOMBSHELL story forever!!! Share before it's deleted!",
  },
  {
    label: "📰 Reputable",
    title: "Federal Reserve holds interest rates steady amid inflation data",
    content:
      "The Federal Reserve on Wednesday left its benchmark interest rate unchanged, according to a statement released after the two-day policy meeting. Researchers at the central bank cited mixed economic data, including a recently published report showing core inflation easing to 2.4%. A spokesperson for the Fed said officials would continue to monitor incoming evidence before considering further policy adjustments. Analysts at several universities suggested the decision was widely expected by markets.",
  },
  {
    label: "🤔 Mixed",
    title: "New study claims coffee may extend lifespan, researchers urge caution",
    content:
      "A new study allegedly suggests that drinking three cups of coffee per day may be linked to a longer lifespan. The research, reportedly published this week, analyzed data from thousands of participants. However, the authors cautioned that the findings appear to show correlation rather than causation, and more peer-reviewed evidence is needed before any health recommendations can be made.",
  },
];

export default function Analyzer({
  initialHistory,
}: {
  initialHistory: AnalysisRow[];
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisRow | null>(null);
  const [history, setHistory] = useState<AnalysisRow[]>(initialHistory);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, content }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error ?? "Failed to analyze.");
      }
      setResult(data.analysis);
      // Refresh history
      const h = await fetch("/api/analyses");
      const hd = await h.json();
      if (hd?.analyses) setHistory(hd.analyses);
      // Scroll to result
      setTimeout(() => {
        document
          .getElementById("result-card")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 50);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  function loadExample(i: number) {
    const ex = EXAMPLES[i];
    setTitle(ex.title);
    setContent(ex.content);
    setResult(null);
    setError(null);
  }

  function clearAll() {
    setTitle("");
    setContent("");
    setResult(null);
    setError(null);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-3 rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl shadow-2xl shadow-black/40"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Submit content to analyze</h3>
          <div className="flex flex-wrap gap-1.5">
            {EXAMPLES.map((ex, i) => (
              <button
                key={ex.label}
                type="button"
                onClick={() => loadExample(i)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-200"
              >
                {ex.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
              Headline / Title
            </label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Breaking: scientists discover…"
              className="w-full rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
              Article body
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Paste the article text here…"
              rows={9}
              className="w-full resize-y rounded-xl border border-white/10 bg-slate-900/60 px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none transition focus:border-cyan-400/60 focus:ring-2 focus:ring-cyan-400/20"
            />
            <div className="mt-1 flex justify-between text-xs text-slate-500">
              <span>{content.trim().split(/\s+/).filter(Boolean).length} words</span>
              <span>{content.length} / 20,000 chars</span>
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
              {error}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-fuchsia-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:shadow-fuchsia-500/30 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
                  Analyzing…
                </span>
              ) : (
                "Analyze for misinformation"
              )}
            </button>
            <button
              type="button"
              onClick={clearAll}
              className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-slate-300 transition hover:bg-white/10"
            >
              Clear
            </button>
          </div>
        </div>
      </form>

      {/* Result + History */}
      <div className="lg:col-span-2 space-y-6">
        <ResultCard result={result} loading={loading} />
        <HistoryCard history={history} onPick={(row) => setResult(row)} />
      </div>
    </div>
  );
}

function ResultCard({
  result,
  loading,
}: {
  result: AnalysisRow | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div
        id="result-card"
        className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl"
      >
        <div className="animate-pulse space-y-4">
          <div className="h-4 w-24 rounded bg-white/10" />
          <div className="h-12 w-32 rounded bg-white/10" />
          <div className="h-2 w-full rounded bg-white/10" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-white/10" />
            <div className="h-3 w-5/6 rounded bg-white/10" />
            <div className="h-3 w-4/6 rounded bg-white/10" />
          </div>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div
        id="result-card"
        className="rounded-3xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center backdrop-blur-xl"
      >
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-cyan-400/20 to-fuchsia-500/20">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="h-6 w-6 text-cyan-300"
            strokeWidth="2"
            stroke="currentColor"
          >
            <path d="M9 12l2 2 4-4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="12" cy="12" r="10" />
          </svg>
        </div>
        <h4 className="mt-4 text-base font-semibold">Awaiting input</h4>
        <p className="mt-1 text-sm text-slate-400">
          Submit a headline or paste an article to see its credibility breakdown.
        </p>
      </div>
    );
  }

  return <ResultDisplay result={result} />;
}

function ResultDisplay({ result }: { result: AnalysisRow }) {
  const v = result.verdict;
  const score = result.credibilityScore;

  const verdictStyles =
    v === "real"
      ? {
          chip: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
          ring: "stroke-emerald-400",
          gradient: "from-emerald-400 to-cyan-400",
          label: "Likely Credible",
          icon: "✓",
        }
      : v === "suspicious"
        ? {
            chip: "bg-amber-500/15 text-amber-300 border-amber-400/30",
            ring: "stroke-amber-400",
            gradient: "from-amber-400 to-orange-500",
            label: "Suspicious",
            icon: "⚠",
          }
        : {
            chip: "bg-rose-500/15 text-rose-300 border-rose-400/30",
            ring: "stroke-rose-400",
            gradient: "from-rose-400 to-fuchsia-500",
            label: "Likely Fake",
            icon: "✕",
          };

  const circumference = 2 * Math.PI * 42;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div
      id="result-card"
      className="rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] p-6 backdrop-blur-xl shadow-2xl shadow-black/40"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${verdictStyles.chip}`}
          >
            <span>{verdictStyles.icon}</span> {verdictStyles.label}
          </span>
          <h4 className="mt-3 line-clamp-2 text-base font-semibold text-white">
            {result.title}
          </h4>
          {result.source && (
            <p className="mt-1 text-xs text-slate-400">via {result.source}</p>
          )}
        </div>
        <div className="relative h-24 w-24 shrink-0">
          <svg viewBox="0 0 100 100" className="-rotate-90">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              className="stroke-white/10"
              strokeWidth="8"
            />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              className={verdictStyles.ring}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              style={{ transition: "stroke-dashoffset 700ms ease" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-2xl font-bold text-white">{score}</span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">
              / 100
            </span>
          </div>
        </div>
      </div>

      {result.summary && (
        <p className="mt-4 rounded-xl border border-white/5 bg-slate-900/40 p-3 text-sm text-slate-300">
          {result.summary}
        </p>
      )}

      {/* Signals */}
      <div className="mt-5">
        <h5 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          Detected signals ({result.signals.length})
        </h5>
        <ul className="space-y-2">
          {result.signals.map((s, i) => (
            <li
              key={i}
              className="flex items-start gap-3 rounded-xl border border-white/5 bg-slate-900/30 p-3"
            >
              <SignalIcon severity={s.severity} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-white">
                    {s.label}
                  </p>
                  <span
                    className={`shrink-0 text-xs font-semibold ${
                      s.weight > 0
                        ? "text-emerald-300"
                        : s.weight < 0
                          ? "text-rose-300"
                          : "text-slate-400"
                    }`}
                  >
                    {s.weight > 0 ? "+" : ""}
                    {s.weight}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">{s.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Stats */}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Words" value={result.stats.wordCount} />
        <Stat label="Sentences" value={result.stats.sentenceCount} />
        <Stat
          label="ALL-CAPS"
          value={`${(result.stats.capsRatio * 100).toFixed(1)}%`}
        />
        <Stat label="Exclaim !" value={result.stats.exclamationCount} />
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl border border-white/5 bg-slate-900/40 p-3 text-center">
      <div className="text-base font-semibold text-white">{value}</div>
      <div className="text-[10px] uppercase tracking-wider text-slate-500">
        {label}
      </div>
    </div>
  );
}

function SignalIcon({ severity }: { severity: Severity }) {
  const map: Record<Severity, { bg: string; color: string; symbol: string }> = {
    positive: { bg: "bg-emerald-500/15", color: "text-emerald-300", symbol: "✓" },
    info: { bg: "bg-sky-500/15", color: "text-sky-300", symbol: "i" },
    warning: { bg: "bg-amber-500/15", color: "text-amber-300", symbol: "!" },
    danger: { bg: "bg-rose-500/15", color: "text-rose-300", symbol: "✕" },
  };
  const m = map[severity];
  return (
    <span
      className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-bold ${m.bg} ${m.color}`}
    >
      {m.symbol}
    </span>
  );
}

function HistoryCard({
  history,
  onPick,
}: {
  history: AnalysisRow[];
  onPick: (row: AnalysisRow) => void;
}) {
  const [items, setItems] = useState(history);

  useEffect(() => {
    setItems(history);
  }, [history]);

  return (
    <div
      id="history"
      className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl"
    >
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          Recent analyses
        </h4>
        <span className="text-xs text-slate-500">{items.length}</span>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          No analyses yet. Submit your first article!
        </p>
      ) : (
        <ul className="max-h-[480px] space-y-2 overflow-y-auto pr-1">
          {items.map((row) => {
            const dot =
              row.verdict === "real"
                ? "bg-emerald-400"
                : row.verdict === "suspicious"
                  ? "bg-amber-400"
                  : "bg-rose-400";
            return (
              <li key={row.id}>
                <button
                  onClick={() => {
                    onPick(row);
                    document
                      .getElementById("result-card")
                      ?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="w-full rounded-xl border border-white/5 bg-slate-900/40 p-3 text-left transition hover:border-white/15 hover:bg-slate-900/70"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} />
                      <p className="truncate text-sm font-medium text-white">
                        {row.title}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-slate-300">
                      {row.credibilityScore}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="truncate">
                      {row.source || "manual entry"}
                    </span>
                    <span>{formatDate(row.createdAt)}</span>
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function formatDate(d: string): string {
  try {
    const date = new Date(d);
    const diff = Date.now() - date.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return date.toLocaleDateString();
  } catch {
    return "";
  }
}
