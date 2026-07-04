import { pgTable, serial, text, integer, timestamp, jsonb, varchar } from "drizzle-orm/pg-core";

export const analyses = pgTable("analyses", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 500 }).notNull(),
  content: text("content").notNull(),
  source: varchar("source", { length: 300 }),
  verdict: varchar("verdict", { length: 32 }).notNull(), // "real" | "suspicious" | "fake"
  credibilityScore: integer("credibility_score").notNull(), // 0..100
  signals: jsonb("signals").notNull(), // array of {label, severity, detail, weight}
  stats: jsonb("stats").notNull(), // { wordCount, sentenceCount, capsRatio, ... }
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Analysis = typeof analyses.$inferSelect;
export type NewAnalysis = typeof analyses.$inferInsert;
