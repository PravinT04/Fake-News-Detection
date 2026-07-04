import { NextResponse } from "next/server";
import { fetchLiveNews } from "@/lib/news";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  const url = new URL(req.url);
  const force = url.searchParams.get("refresh") === "1";
  const data = await fetchLiveNews(force);
  return NextResponse.json(data);
}
