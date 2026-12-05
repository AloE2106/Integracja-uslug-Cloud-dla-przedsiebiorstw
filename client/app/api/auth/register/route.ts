import { NextRequest, NextResponse } from "next/server";
import { createUser, UsernameTakenError } from "@/lib/server/users";
import { hashPassword, normalizeUsername, validateRegistration } from "@/lib/server/password";
import { createSession, sessionCookie } from "@/lib/server/sessions";
import { isTrustedOrigin, readSmallJson } from "@/lib/server/security";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!isTrustedOrigin(req)) return NextResponse.json({ error: "Niedozwolone pochodzenie" }, { status: 403 });
  try {
    const { username, password } = await readSmallJson(req);
    const error = validateRegistration(username, password);
    if (error) return NextResponse.json({ error }, { status: 400 });

    const normalized = normalizeUsername(username as string);
    const hashed = await hashPassword(password as string);
    const user = await createUser(normalized, hashed);
    const token = await createSession(user.id);
    const res = NextResponse.json({ user }, { status: 201 });
    res.cookies.set(sessionCookie.name, token, sessionCookie.options);
    return res;
  } catch (error: unknown) {
    if (error instanceof UsernameTakenError ||
        (typeof error === "object" && error !== null && "code" in error && error.code === 6)) {
      return NextResponse.json({ error: "Ta nazwa użytkownika jest już zajęta" }, { status: 409 });
    }
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Niepoprawny JSON" }, { status: 400 });
    console.error("register failed", error);
    return NextResponse.json({ error: "Nie udało się utworzyć konta" }, { status: 500 });
  }
}