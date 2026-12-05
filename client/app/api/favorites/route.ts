import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/sessions";
import { isTrustedOrigin, readSmallJson } from "@/lib/server/security";
import { addFavorite, listFavorites, removeFavorite } from "@/lib/server/favorites";
import { getCityById } from "@/lib/server/locations";

export const runtime = "nodejs";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Zaloguj się" }, { status: 401 });
  return NextResponse.json({ favorites: await listFavorites(user.id) });
}

export async function POST(req: NextRequest) {
  if (!isTrustedOrigin(req)) return NextResponse.json({ error: "Niedozwolone pochodzenie" }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Zaloguj się" }, { status: 401 });
  try {
    const { cityId } = await readSmallJson(req);
    if (!Number.isSafeInteger(cityId) || (cityId as number) <= 0) {
      return NextResponse.json({ error: "Niepoprawne ID miasta" }, { status: 400 });
    }
    const city = await getCityById(cityId as number);
    if (!city) return NextResponse.json({ error: "Nie znaleziono miasta" }, { status: 404 });
    const id = await addFavorite(user.id, city);
    return NextResponse.json({ id }, { status: 201 });
  } catch (error) {
    console.error("favorite add failed", error);
    return NextResponse.json({ error: "Nie udało się dodać miasta" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!isTrustedOrigin(req)) return NextResponse.json({ error: "Niedozwolone pochodzenie" }, { status: 403 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Zaloguj się" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(id)) {
    return NextResponse.json({ error: "Niepoprawne ID" }, { status: 400 });
  }
  await removeFavorite(user.id, id);
  return NextResponse.json({ ok: true });
}
