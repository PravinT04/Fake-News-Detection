// Heuristic fake-news / credibility analyzer.
// Pure TypeScript — runs server-side, no external API required.

export type Severity = "positive" | "info" | "warning" | "danger";

export interface Signal {
  label: string;
  detail: string;
  severity: Severity;
  weight: number; // negative reduces credibility, positive increases it
}

export interface Stats {
  wordCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  capsRatio: number; // ratio of ALL-CAPS words (acronyms excluded)
  exclamationCount: number;
  questionCount: number;
  uniqueWordRatio: number;
  longestAllCapsStreak: number;
}

export interface DetectionResult {
  verdict: "real" | "suspicious" | "fake";
  credibilityScore: number; // 0..100
  signals: Signal[];
  stats: Stats;
  summary: string;
}

// Lexicons — kept compact but representative.
const SENSATIONAL_WORDS = [
  "shocking", "shocked", "unbelievable", "miracle", "miraculous",
  "obliterated", "stunning", "bombshell", "horrifying", "outrageous",
  "jaw-dropping", "mind-blowing", "terrifying", "savage",
];

const CLICKBAIT_PHRASES = [
  "you won't believe", "what happens next", "doctors hate", "one weird trick",
  "this will blow your mind", "click here", "number 7 will shock",
  "they don't want you to know", "wake up sheeple",
  "mainstream media won't", "they're hiding", "big pharma",
];

const CONSPIRACY_FLAGS = [
  "illuminati", "new world order", "false flag", "crisis actor", "chemtrails",
  "flat earth", "lizard people", "globalist plot", "mind control",
  "deep state", "psyop", "plandemic",
];

const HEDGE_WORDS = [
  "allegedly", "reportedly", "according to", "sources say", "claimed",
  "appears to", "suggests that", "may have", "is said to", "officials said",
  "the report said", "a statement said",
];

const CREDIBILITY_MARKERS = [
  "study", "research", "researchers", "professor", "university", "published",
  "journal", "data", "statistics", "evidence", "peer-reviewed", "official",
  "spokesperson", "report", "documented", "confirmed", "minister",
  "president", "court", "ruling", "agency", "department", "ministry",
  "government", "police", "officer", "investigators", "analysts",
];

const REPUTABLE_SOURCES = [
  "reuters", "associated press", "ap news", "apnews", "bbc", "npr",
  "the guardian", "guardian", "the new york times", "nytimes",
  "the washington post", "washingtonpost", "the wall street journal", "wsj",
  "bloomberg", "the economist", "nature", "science", "pubmed", "who.int",
  "cdc.gov", "nasa.gov", "al jazeera", "dw.com", "deutsche welle",
  "france 24", "abc news", "cbs news", "nbc news", "cnn", "pbs", "axios",
  "politico", "the times", "financial times", "ft.com", "google news",
];

const LOW_TRUST_SOURCES = [
  "infowars", "naturalnews", "yournewswire", "worldnewsdailyreport",
  "thegatewaypundit", "beforeitsnews", "breitbart",
];

// Common acronyms / proper nouns that look like ALL-CAPS but are normal in journalism.
const ACRONYM_WHITELIST = new Set([
  "US", "USA", "UK", "EU", "UN", "NATO", "NHS", "NASA", "FBI", "CIA",
  "CDC", "WHO", "WHO'S", "FDA", "IRS", "DOJ", "DOD", "EPA", "USDA",
  "GOP", "DNC", "RNC", "POTUS", "VP", "MP", "PM", "CEO", "CFO", "CTO",
  "COO", "AI", "API", "CPU", "GPU", "IT", "IP", "TV", "PC", "VR", "AR",
  "GDP", "IPO", "ETF", "IMF", "OPEC", "WTO", "BRICS", "ASEAN", "G7", "G20",
  "COVID", "COVID-19", "HIV", "AIDS", "DNA", "RNA", "MRI", "CT", "ICU",
  "SUV", "EV", "NFL", "NBA", "MLB", "NHL", "FIFA", "UEFA", "NYC", "LA",
  "DC", "UAE", "USSR", "ISIS", "ISIL", "PDF", "URL", "USB", "GPS", "LED",
  "OK", "PR", "HR", "Q1", "Q2", "Q3", "Q4", "II", "III", "IV", "VI",
  "VII", "VIII", "IX", "XI", "XII", "BBC", "CNN", "NPR", "AP", "AFP",
  "NSA", "TSA", "ICE", "DHS", "MoD", "RAF", "IDF", "PLA", "PLO", "PA",
  "ECB", "BOE", "RBI", "PBOC", "S&P", "NYSE", "NASDAQ", "FTSE", "DAX",
]);

function countOccurrences(text: string, terms: string[]): { count: number; hits: string[] } {
  const lower = text.toLowerCase();
  const hits: string[] = [];
  let count = 0;
  for (const term of terms) {
    const re = new RegExp(`(^|[^a-z])${escapeRegExp(term)}([^a-z]|$)`, "gi");
    const m = lower.match(re);
    if (m && m.length > 0) {
      count += m.length;
      hits.push(term);
    }
  }
  return { count, hits };
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function computeStats(text: string): Stats {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const sentences = trimmed.split(/[.!?]+\s/).filter((s) => s.trim().length > 0);
  const sentenceCount = Math.max(1, sentences.length);
  const avgWordsPerSentence = wordCount / sentenceCount;

  let capsWords = 0;
  let longestStreak = 0;
  let currentStreak = 0;
  for (const w of words) {
    const cleaned = w.replace(/[^A-Za-z0-9-]/g, "");
    const letters = cleaned.replace(/[^A-Za-z]/g, "");
    // Acronym whitelist check (case-insensitive on the cleaned form)
    if (ACRONYM_WHITELIST.has(cleaned.toUpperCase())) {
      currentStreak = 0;
      continue;
    }
    // Only count as shouting if 4+ letters and all caps (3-letter unknowns are often acronyms)
    if (letters.length >= 4 && letters === letters.toUpperCase()) {
      capsWords += 1;
      currentStreak += 1;
      longestStreak = Math.max(longestStreak, currentStreak);
    } else {
      currentStreak = 0;
    }
  }
  const capsRatio = wordCount > 0 ? capsWords / wordCount : 0;

  const exclamationCount = (text.match(/!/g) || []).length;
  const questionCount = (text.match(/\?/g) || []).length;

  const uniq = new Set(words.map((w) => w.toLowerCase().replace(/[^a-z0-9]/g, "")));
  uniq.delete("");
  const uniqueWordRatio = wordCount > 0 ? uniq.size / wordCount : 0;

  return {
    wordCount,
    sentenceCount,
    avgWordsPerSentence: Number(avgWordsPerSentence.toFixed(2)),
    capsRatio: Number(capsRatio.toFixed(3)),
    exclamationCount,
    questionCount,
    uniqueWordRatio: Number(uniqueWordRatio.toFixed(3)),
    longestAllCapsStreak: longestStreak,
  };
}

export function analyzeText(opts: {
  title: string;
  content: string;
  source?: string;
}): DetectionResult {
  const { title, content, source } = opts;
  const fullText = `${title}\n${content}`;
  const stats = computeStats(fullText);
  const signals: Signal[] = [];

  // Detect source reputation up-front so we can adjust penalties accordingly.
  let isReputable = false;
  let isLowTrust = false;
  if (source && source.trim().length > 0) {
    const src = source.toLowerCase();
    isReputable = REPUTABLE_SOURCES.some((r) => src.includes(r));
    isLowTrust = LOW_TRUST_SOURCES.some((r) => src.includes(r));
  }

  // Treat short content (e.g. RSS snippets) more leniently — many penalties don't apply
  const isShortSnippet = stats.wordCount < 60;

  // Baseline: higher when source is reputable, lower when low-trust, neutral otherwise.
  let score = isReputable ? 85 : isLowTrust ? 35 : 75;

  // 1. Sensational vocabulary
  const sens = countOccurrences(fullText, SENSATIONAL_WORDS);
  if (sens.count >= 1) {
    const weight = -Math.min(18, sens.count * 4);
    score += weight;
    signals.push({
      label: `Sensational language (${sens.count})`,
      detail: `Detected emotionally charged words: ${sens.hits.slice(0, 6).join(", ")}.`,
      severity: sens.count >= 3 ? "danger" : "warning",
      weight,
    });
  }

  // 2. Clickbait phrases
  const clickbait = countOccurrences(fullText, CLICKBAIT_PHRASES);
  if (clickbait.count >= 1) {
    const weight = -Math.min(25, clickbait.count * 10);
    score += weight;
    signals.push({
      label: `Clickbait phrasing (${clickbait.count})`,
      detail: `Found classic clickbait patterns: "${clickbait.hits.slice(0, 3).join('", "')}".`,
      severity: "danger",
      weight,
    });
  }

  // 3. Conspiracy markers
  const conspiracy = countOccurrences(fullText, CONSPIRACY_FLAGS);
  if (conspiracy.count >= 1) {
    const weight = -Math.min(30, conspiracy.count * 12);
    score += weight;
    signals.push({
      label: `Conspiracy keywords (${conspiracy.count})`,
      detail: `Common conspiracy-theory markers present: ${conspiracy.hits.slice(0, 4).join(", ")}.`,
      severity: "danger",
      weight,
    });
  }

  // 4. ALL CAPS ratio (acronyms already excluded in computeStats)
  if (stats.capsRatio > 0.08) {
    const weight = -Math.min(15, Math.round(stats.capsRatio * 100));
    score += weight;
    signals.push({
      label: "Excessive ALL-CAPS",
      detail: `${(stats.capsRatio * 100).toFixed(1)}% of words are written in all capitals — typical of low-quality or inflammatory content.`,
      severity: stats.capsRatio > 0.18 ? "danger" : "warning",
      weight,
    });
  } else if (stats.wordCount > 20) {
    signals.push({
      label: "Normal capitalization",
      detail: "Capitalization usage falls within expected editorial ranges.",
      severity: "positive",
      weight: 2,
    });
    score += 2;
  }

  // 5. Excessive exclamation
  if (stats.exclamationCount >= 3) {
    const weight = -Math.min(12, stats.exclamationCount * 2);
    score += weight;
    signals.push({
      label: `Excessive exclamation marks (${stats.exclamationCount})`,
      detail: "Frequent exclamation marks are uncommon in vetted journalism.",
      severity: "warning",
      weight,
    });
  }

  // 6. Credibility markers — lower threshold for short snippets
  const cred = countOccurrences(fullText, CREDIBILITY_MARKERS);
  const credThreshold = isShortSnippet ? 1 : 2;
  if (cred.count >= credThreshold) {
    const weight = Math.min(15, cred.count * 3);
    score += weight;
    signals.push({
      label: `Credibility markers (${cred.count})`,
      detail: `References to evidence-based language: ${cred.hits.slice(0, 5).join(", ")}.`,
      severity: "positive",
      weight,
    });
  } else if (!isShortSnippet && !isReputable) {
    // Only penalize when we have enough text AND the source isn't already trusted
    signals.push({
      label: "Few evidence references",
      detail: "Article lacks references to studies, data, experts, or official statements.",
      severity: "warning",
      weight: -6,
    });
    score -= 6;
  }

  // 7. Hedge / attribution
  const hedge = countOccurrences(fullText, HEDGE_WORDS);
  if (hedge.count >= 1) {
    const weight = Math.min(10, hedge.count * 3);
    score += weight;
    signals.push({
      label: `Source attribution (${hedge.count})`,
      detail: `Uses attribution language like "${hedge.hits.slice(0, 3).join('", "')}" — common in responsible reporting.`,
      severity: "positive",
      weight,
    });
  }

  // 8. Source reputation signal (informational — score impact already baked into baseline)
  if (source && source.trim().length > 0) {
    if (isReputable) {
      signals.push({
        label: "Reputable outlet",
        detail: `"${source}" matches a known high-credibility news organization.`,
        severity: "positive",
        weight: 10,
      });
    } else if (isLowTrust) {
      signals.push({
        label: "Low-credibility outlet",
        detail: `"${source}" matches a known low-credibility or conspiracy-leaning site.`,
        severity: "danger",
        weight: -30,
      });
    } else {
      signals.push({
        label: "Unknown source",
        detail: `"${source}" is not on our curated reputable or low-trust lists. Verify it independently.`,
        severity: "info",
        weight: 0,
      });
    }
  }

  // 9. Shouty headline
  if (title.length > 0) {
    const titleWords = title.split(/\s+/).filter(Boolean);
    let titleCapsWords = 0;
    for (const w of titleWords) {
      const cleaned = w.replace(/[^A-Za-z0-9-]/g, "");
      if (ACRONYM_WHITELIST.has(cleaned.toUpperCase())) continue;
      const letters = cleaned.replace(/[^A-Za-z]/g, "");
      if (letters.length >= 4 && letters === letters.toUpperCase()) {
        titleCapsWords += 1;
      }
    }
    const titleCapsRatio = titleWords.length > 0 ? titleCapsWords / titleWords.length : 0;
    if (titleCapsRatio > 0.35) {
      score -= 12;
      signals.push({
        label: "Shouty headline",
        detail: "Headline contains many ALL-CAPS words (after excluding common acronyms), which correlates with tabloid-style content.",
        severity: "warning",
        weight: -12,
      });
    }
  }

  // 10. Length signals — only warn on very short content if no other positives, and never for reputable sources
  if (stats.wordCount > 250) {
    score += 5;
    signals.push({
      label: "Substantive length",
      detail: `${stats.wordCount} words provides room for nuance and context.`,
      severity: "positive",
      weight: 5,
    });
  } else if (stats.wordCount < 15 && !isReputable) {
    score -= 5;
    signals.push({
      label: "Very short snippet",
      detail: `Only ${stats.wordCount} words — too little context to substantiate strong claims.`,
      severity: "warning",
      weight: -5,
    });
  }

  // Clamp
  score = Math.max(0, Math.min(100, Math.round(score)));

  const verdict: DetectionResult["verdict"] =
    score >= 65 ? "real" : score >= 40 ? "suspicious" : "fake";

  const summary =
    verdict === "real"
      ? "This text shows characteristics consistent with credible reporting. Always cross-check with primary sources."
      : verdict === "suspicious"
        ? "This text shows mixed signals. Verify the claims with reputable outlets before trusting or sharing."
        : "This text shows strong indicators of misinformation or low-quality content. Do not share without verification.";

  return { verdict, credibilityScore: score, signals, stats, summary };
}
