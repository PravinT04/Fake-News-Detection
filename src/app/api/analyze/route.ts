import { NextResponse } from "next/server";
import { db } from "@/db";
import { analyses } from "@/db/schema";
import { analyzeText } from "@/lib/detector";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const title: string = (body?.title ?? "").toString().trim();
    const content: string = (body?.content ?? "").toString().trim();
    const source: string | undefined = body?.source
      ? body.source.toString().trim()
      : undefined;

    if (!title && !content) {
      return NextResponse.json(
        { error: "Please provide a headline or article body to analyze." },
        { status: 400 },
      );
    }

    if (content.length > 20000) {
      return NextResponse.json(
        { error: "Article body is too long (max 20,000 characters)." },
        { status: 400 },
      );
    }

    const effectiveTitle = title || content.slice(0, 80);
    const result = analyzeText({
      title: effectiveTitle,
      content: content || title,
      source,
    });

    const [inserted] = await db
      .insert(analyses)
      .values({
        title: effectiveTitle.slice(0, 500),
        content: content || title,
        source: source ?? null,
        verdict: result.verdict,
        credibilityScore: result.credibilityScore,
        signals: result.signals,
        stats: result.stats,
      })
      .returning();

    return NextResponse.json({
      analysis: {
        ...inserted,
        summary: result.summary,
      },
    });
  } catch (err) {
    console.error("Analyze error:", err);
    return NextResponse.json(
      { error: "Something went wrong analyzing the text." },
      { status: 500 },
    );
  }
}
