// Live news fetcher using free public RSS feeds — no API key required.
// Each item is scored by our credibility detector.

import { analyzeText, type DetectionResult } from "./detector";

export interface NewsItem {
  id: string;
  title: string;
  description: string;
  link: string;
  source: string;
  publishedAt: string;
  category: string;
  analysis: DetectionResult;
}

interface Feed {
  name: string;
  url: string;
  category: string;
}

// Mix of reputable outlets + a few tabloid-leaning ones so users see varied scores.
const FEEDS: Feed[] = [
  { name: "BBC News", url: "https://feeds.bbci.co.uk/news/world/rss.xml", category: "World" },
  { name: "NPR", url: "https://feeds.npr.org/1001/rss.xml", category: "Top" },
  { name: "The Guardian", url: "https://www.theguardian.com/world/rss", category: "World" },
  { name: "Reuters (Google News)", url: "https://news.google.com/rss/search?q=when:24h+site:reuters.com&hl=en-US&gl=US&ceid=US:en", category: "Top" },
  { name: "Associated Press (Google News)", url: "https://news.google.com/rss/search?q=when:24h+site:apnews.com&hl=en-US&gl=US&ceid=US:en", category: "Top" },
  { name: "BBC Technology", url: "https://feeds.bbci.co.uk/news/technology/rss.xml", category: "Tech" },
  { name: "Google News Top", url: "https://news.google.com/rss?hl=en-US&gl=US&ceid=US:en", category: "Top" },
];

// Simple in-memory cache so repeated requests don't hammer feeds.
let cache: { ts: number; items: NewsItem[] } | null = null;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function stripHtml(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const m = xml.match(re);
  return m ? stripHtml(m[1]) : "";
}

function parseRss(xml: string): Array<{
  title: string;
  description: string;
  link: string;
  pubDate: string;
}> {
  const items: Array<{ title: string; description: string; link: string; pubDate: string }> = [];
  const itemRegex = /<item[\s\S]*?>([\s\S]*?)<\/item>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null) {
    const block = match[1];
    const title = extractTag(block, "title");
    const description = extractTag(block, "description");
    const link = extractTag(block, "link");
    const pubDate = extractTag(block, "pubDate");
    if (title) items.push({ title, description, link, pubDate });
  }
  return items;
}

async function fetchFeed(feed: Feed, signal: AbortSignal): Promise<NewsItem[]> {
  try {
    const res = await fetch(feed.url, {
      signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; TruthLensBot/1.0; +https://truthlens.example)",
        Accept: "application/rss+xml, application/xml, text/xml",
      },
      // Don't let Next cache the raw HTTP response — we use our own in-memory cache.
      cache: "no-store",
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const raw = parseRss(xml).slice(0, 6);
    return raw.map((item, idx) => {
      const analysis = analyzeText({
        title: item.title,
        content: item.description || item.title,
        source: feed.name,
      });
      return {
        id: `${feed.name}-${idx}-${item.link || item.title}`.slice(0, 200),
        title: item.title,
        description: item.description || "",
        link: item.link,
        source: feed.name,
        publishedAt: item.pubDate || new Date().toISOString(),
        category: feed.category,
        analysis,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchLiveNews(force = false): Promise<{
  items: NewsItem[];
  fetchedAt: string;
  cached: boolean;
}> {
  if (!force && cache && Date.now() - cache.ts < CACHE_TTL_MS) {
    return {
      items: cache.items,
      fetchedAt: new Date(cache.ts).toISOString(),
      cached: true,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const results = await Promise.all(FEEDS.map((f) => fetchFeed(f, controller.signal)));
    clearTimeout(timeout);
    const flat = results.flat();

    // De-duplicate by lower-cased title.
    const seen = new Set<string>();
    const deduped: NewsItem[] = [];
    for (const item of flat) {
      const key = item.title.toLowerCase().slice(0, 120);
      if (seen.has(key)) continue;
      seen.add(key);
      deduped.push(item);
    }

    // Sort: most recent first when we can parse the date, else stable.
    deduped.sort((a, b) => {
      const da = Date.parse(a.publishedAt);
      const db = Date.parse(b.publishedAt);
      if (isNaN(da) && isNaN(db)) return 0;
      if (isNaN(da)) return 1;
      if (isNaN(db)) return -1;
      return db - da;
    });

    const limited = deduped.slice(0, 30);
    cache = { ts: Date.now(), items: limited };
    return { items: limited, fetchedAt: new Date().toISOString(), cached: false };
  } catch {
    clearTimeout(timeout);
    if (cache) {
      return {
        items: cache.items,
        fetchedAt: new Date(cache.ts).toISOString(),
        cached: true,
      };
    }
    return { items: [], fetchedAt: new Date().toISOString(), cached: false };
  }
}
