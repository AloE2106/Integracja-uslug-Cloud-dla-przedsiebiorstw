import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/sessions";

export const runtime = "nodejs";
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Brak sesji" }, { status: 401 });
  return NextResponse.json({ user: { id: user.id, username: user.username } });
}
