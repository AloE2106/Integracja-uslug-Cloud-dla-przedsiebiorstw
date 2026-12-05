import { NextRequest, NextResponse } from "next/server";
import { searchCities } from "@/lib/server/locations";

export const runtime = "nodejs";
export async function GET(req: NextRequest) {
  const term = req.nextUrl.searchParams.get("name")?.trim() ?? "";
  if (term.length < 2 || term.length > 80) {
    return NextResponse.json({ error: "Podaj 2–80 znaków" }, { status: 400 });
  }
  try {
    return NextResponse.json({ results: await searchCities(term) });
  } catch {
    return NextResponse.json({ error: "Nie można pobrać miast" }, { status: 502 });
  }
}
