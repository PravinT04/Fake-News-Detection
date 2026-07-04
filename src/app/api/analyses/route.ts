import { NextResponse } from "next/server";
import { db } from "@/db";
import { analyses } from "@/db/schema";
import { desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await db
      .select()
      .from(analyses)
      .orderBy(desc(analyses.createdAt))
      .limit(20);
    return NextResponse.json({ analyses: rows });
  } catch (err) {
    console.error("List analyses error:", err);
    return NextResponse.json({ error: "Failed to load history." }, { status: 500 });
  }
}
