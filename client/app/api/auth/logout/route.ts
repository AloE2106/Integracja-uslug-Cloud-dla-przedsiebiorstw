import { NextRequest, NextResponse } from "next/server";
import { currentToken, destroySession, sessionCookie } from "@/lib/server/sessions";
import { isTrustedOrigin } from "@/lib/server/security";

export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  if (!isTrustedOrigin(req)) return NextResponse.json({ error: "Niedozwolone pochodzenie" }, { status: 403 });
  await destroySession(await currentToken());
  const res = NextResponse.json({ ok: true });
  res.cookies.set(sessionCookie.name, "", { ...sessionCookie.options, maxAge: 0 });
  return res;
}
