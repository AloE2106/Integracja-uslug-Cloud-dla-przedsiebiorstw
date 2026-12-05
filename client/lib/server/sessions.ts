import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { Timestamp } from "firebase-admin/firestore";
import { db } from "./firebase";
import { getUserById } from "./users";

const COOKIE = "wd_session";
const WEEK_SECONDS = 7 * 24 * 60 * 60;
const tokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  await db.collection("sessions").doc(tokenHash(token)).set({
    userId,
    expiresAt: Timestamp.fromMillis(Date.now() + WEEK_SECONDS * 1000),
  });
  return token;
}

export async function destroySession(token: string | undefined) {
  if (token) await db.collection("sessions").doc(tokenHash(token)).delete();
}

export async function getSessionUser() {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const session = await db.collection("sessions").doc(tokenHash(token)).get();
  const userId = session.get("userId") as string | undefined;
  const expiresAt = session.get("expiresAt") as Timestamp | undefined;
  if (!userId || !expiresAt || expiresAt.toMillis() <= Date.now()) return null;
  return getUserById(userId);
}

export const sessionCookie = {
  name: COOKIE,
  maxAge: WEEK_SECONDS,
  options: {
    httpOnly: true,
    secure: process.env.APP_ORIGIN?.startsWith("https://") ?? false,
    sameSite: "lax" as const,
    path: "/",
    maxAge: WEEK_SECONDS,
  },
};

export async function currentToken() {
  return (await cookies()).get(COOKIE)?.value;
}
