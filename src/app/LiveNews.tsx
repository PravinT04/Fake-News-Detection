"use client";

import { useCallback, useEffect, useState } from "react";

type Severity = "positive" | "info" | "warning" | "danger";

interface Signal {
  label: string;
  detail: string;
  severity: Severity;
  weight: number;
}

interface NewsItem {
  id: string;
  title: string;
  description: string;
  link: string;
  source: string;
  publishedAt: string;
  category: string;
  analysis: {
    verdict: "real" | "suspicious" | "fake";
    credibilityScore: number;
    signals: Signal[];
    summary: string;
  };
}

interface FeedResponse {
  items: NewsItem[];
  fetchedAt: string;
  cached: boolean;
}

type Filter = "all" | "real" | "suspicious" | "fake";

export default function LiveNews() {
  const [data, setData] = useState<FeedResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<string | null>(null);

  const load = useCallback(async (force = false) => {
    try {
      if (force) setRefreshing(true);
      else setLoading(true);
      setError(null);
      const res = await fetch(`/api/news${force ? "?refresh=1" : ""}`, {
        cache: "no-store",
      });
      const json: FeedResponse = await res.json();
      setData(json);
    } catch {
      setError("Could not load live news. Please try again.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load(false);
  }, [load]);

  const items = data?.items ?? [];
  const filtered = items.filter((i) => filter === "all" || i.analysis.verdict === filter);

  const counts = {
    all: items.length,
    real: items.filter((i) => i.analysis.verdict === "real").length,
    suspicious: items.filter((i) => i.analysis.verdict === "suspicious").length,
    fake: items.filter((i) => i.analysis.verdict === "fake").length,
  };

  const avgScore =
    items.length > 0
      ? Math.round(
          items.reduce((s, i) => s + i.analysis.credibilityScore, 0) / items.length,
        )
      : 0;

  return (
    <section
      id="live-news"
      className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur-xl"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
            </span>
            <h3 className="text-xl font-bold tracking-tight sm:text-2xl">
              Live News Feed
            </h3>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Today&apos;s headlines from BBC, NPR, The Guardian, Reuters, AP & more — auto-scored for credibility.
          </p>
          {data && (
            <p className="mt-1 text-xs text-slate-500">
              Updated {timeAgo(data.fetchedAt)}
              {data.cached ? " · cached" : " · fresh"}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden rounded-xl border border-white/10 bg-slate-900/40 px-3 py-2 text-center sm:block">
            <div className="text-lg font-bold text-white">{avgScore}</div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              avg score
            </div>
          </div>
          <button
            onClick={() => load(true)}
            disabled={refreshing || loading}
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-400/40 hover:bg-cyan-400/10 hover:text-cyan-200 disabled:opacity-50"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            >
              <path d="M3 12a9 9 0 0 1 15-6.7L21 8" strokeLinecap="round" />
              <path d="M21 3v5h-5" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M21 12a9 9 0 0 1-15 6.7L3 16" strokeLinecap="round" />
              <path d="M3 21v-5h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Filter chips */}
      <div className="mt-5 flex flex-wrap gap-2">
        {(
          [
            { key: "all", label: "All", color: "from-slate-400 to-slate-500" },
            { key: "real", label: "Credible", color: "from-emerald-400 to-cyan-500" },
            { key: "suspicious", label: "Suspicious", color: "from-amber-400 to-orange-500" },
            { key: "fake", label: "Low trust", color: "from-rose-400 to-fuchsia-500" },
          ] as const
        ).map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                active
                  ? "border-white/20 bg-white/10 text-white"
                  : "border-white/5 bg-white/[0.03] text-slate-400 hover:border-white/15 hover:text-slate-200"
              }`}
            >
              <span className={`h-1.5 w-3 rounded-full bg-gradient-to-r ${f.color}`} />
              {f.label}
              <span className="rounded-full bg-white/10 px-1.5 text-[10px] font-semibold text-slate-300">
                {counts[f.key]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="mt-5">
        {loading && !data ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-white/5 bg-white/[0.03]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            No headlines match this filter.
          </p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {filtered.map((item) => (
              <NewsCard
                key={item.id}
                item={item}
                isOpen={expanded === item.id}
                onToggle={() =>
                  setExpanded((cur) => (cur === item.id ? null : item.id))
                }
              />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function NewsCard({
  item,
  isOpen,
  onToggle,
}: {
  item: NewsItem;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const v = item.analysis.verdict;
  const style =
    v === "real"
      ? {
          ring: "ring-emerald-400/30",
          chip: "bg-emerald-500/15 text-emerald-300 border-emerald-400/30",
          bar: "from-emerald-400 to-cyan-400",
          label: "Credible",
        }
      : v === "suspicious"
        ? {
            ring: "ring-amber-400/30",
            chip: "bg-amber-500/15 text-amber-300 border-amber-400/30",
            bar: "from-amber-400 to-orange-500",
            label: "Suspicious",
          }
        : {
            ring: "ring-rose-400/30",
            chip: "bg-rose-500/15 text-rose-300 border-rose-400/30",
            bar: "from-rose-400 to-fuchsia-500",
            label: "Low trust",
          };

  return (
    <li
      className={`group relative overflow-hidden rounded-2xl border border-white/10 bg-slate-900/40 p-4 ring-1 ${style.ring} transition hover:bg-slate-900/70`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.chip}`}
            >
              {style.label}
            </span>
            <span className="truncate text-[11px] text-slate-500">
              {item.source} · {timeAgo(item.publishedAt)}
            </span>
          </div>
          <h4 className="mt-2 line-clamp-3 text-sm font-semibold leading-snug text-white">
            {item.title}
          </h4>
          {item.description && (
            <p className="mt-1.5 line-clamp-2 text-xs text-slate-400">
              {item.description}
            </p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-xl font-bold text-white">
            {item.analysis.credibilityScore}
          </div>
          <div className="text-[9px] uppercase tracking-wider text-slate-500">
            / 100
          </div>
        </div>
      </div>

      {/* Score bar */}
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/5">
        <div
          className={`h-full rounded-full bg-gradient-to-r ${style.bar}`}
          style={{ width: `${item.analysis.credibilityScore}%` }}
        />
      </div>

      {/* Actions */}
      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <button
          onClick={onToggle}
          className="inline-flex items-center gap-1 text-slate-400 transition hover:text-white"
        >
          {isOpen ? "Hide" : "Show"} signals ({item.analysis.signals.length})
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className={`h-3 w-3 transition-transform ${isOpen ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {item.link && (
          <a
            href={item.link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-cyan-300 transition hover:text-cyan-200"
          >
            Read source
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-3 w-3"
            >
              <path d="M7 17 17 7" strokeLinecap="round" />
              <path d="M8 7h9v9" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
        )}
      </div>

      {/* Expanded signals */}
      {isOpen && (
        <div className="mt-3 space-y-1.5 border-t border-white/5 pt-3">
          {item.analysis.signals.slice(0, 6).map((s, i) => (
            <div
              key={i}
              className="flex items-start gap-2 text-[11px] leading-snug"
            >
              <span
                className={`mt-0.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full ${
                  s.severity === "positive"
                    ? "bg-emerald-400"
                    : s.severity === "warning"
                      ? "bg-amber-400"
                      : s.severity === "danger"
                        ? "bg-rose-400"
                        : "bg-sky-400"
                }`}
              />
              <div className="flex-1">
                <span className="font-medium text-slate-200">{s.label}</span>
                <span
                  className={`ml-1.5 font-semibold ${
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
                <p className="text-slate-400">{s.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </li>
  );
}

function timeAgo(iso: string): string {
  try {
    const d = new Date(iso);
    const diff = Date.now() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  } catch {
    return "";
  }
}
