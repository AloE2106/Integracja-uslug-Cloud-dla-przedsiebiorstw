import "server-only";
import type { NextRequest } from "next/server";

// Ochrona operacji modyfikujących dane przed wywołaniem z obcej strony.
export function isTrustedOrigin(req: NextRequest) {
  const expected = process.env.APP_ORIGIN ?? new URL(req.url).origin;
  return req.headers.get("origin") === expected;
}

export async function readSmallJson(req: NextRequest) {
  const length = Number(req.headers.get("content-length") ?? 0);
  if (length > 8192) throw new Error("Za duże żądanie");
  return req.json() as Promise<Record<string, unknown>>;
}
