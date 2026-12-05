import { NextRequest, NextResponse } from "next/server";
import { findUserByUsername } from "@/lib/server/users";
import { verifyPassword } from "@/lib/server/password";
import { createSession, sessionCookie } from "@/lib/server/sessions";
import { isTrustedOrigin, readSmallJson } from "@/lib/server/security";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  if (!isTrustedOrigin(req)) return NextResponse.json({ error: "Niedozwolone pochodzenie" }, { status: 403 });
  try {
    const { username, password } = await readSmallJson(req);
    if (typeof username !== "string" || typeof password !== "string" ||
        username.length > 30 || password.length > 500) {
      return NextResponse.json({ error: "Niepoprawne dane" }, { status: 400 });
    }
    const user = await findUserByUsername(username);
    const valid = user ? await verifyPassword(password, user.passwordHash) : false;
    if (!user || !valid) {
      return NextResponse.json({ error: "Niepoprawna nazwa użytkownika lub hasło" }, { status: 401 });
    }
    const token = await createSession(user.id);
    const res = NextResponse.json({ user: { id: user.id, username: user.username } });
    res.cookies.set(sessionCookie.name, token, sessionCookie.options);
    return res;
  } catch (error) {
    console.error("login failed", error);
    return NextResponse.json({ error: "Błąd logowania" }, { status: 500 });
  }
}