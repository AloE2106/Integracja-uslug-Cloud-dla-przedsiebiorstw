import "server-only";

export type City = {
  id: number;
  cityName: string;
  country: string;
  latitude: number;
  longitude: number;
};

type RawCity = {
  id?: unknown;
  name?: unknown;
  country?: unknown;
  latitude?: unknown;
  longitude?: unknown;
};

function parseCity(value: RawCity): City | null {
  if (!Number.isSafeInteger(value.id) || typeof value.name !== "string" ||
      typeof value.country !== "string" || typeof value.latitude !== "number" ||
      typeof value.longitude !== "number" || !Number.isFinite(value.latitude) ||
      !Number.isFinite(value.longitude)) return null;
  return {
    id: value.id as number,
    cityName: value.name,
    country: value.country,
    latitude: value.latitude,
    longitude: value.longitude,
  };
}

export async function searchCities(term: string): Promise<City[]> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", term);
  url.searchParams.set("count", "6");
  url.searchParams.set("language", "pl");
  url.searchParams.set("format", "json");
  const response = await fetch(url, { next: { revalidate: 3600 } });
  if (!response.ok) throw new Error("Open-Meteo: błąd wyszukiwania");
  const data = (await response.json()) as { results?: RawCity[] };
  return (data.results ?? []).map(parseCity).filter((c): c is City => c !== null);
}

export async function getCityById(id: number): Promise<City | null> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/get");
  url.searchParams.set("id", String(id));
  url.searchParams.set("language", "pl");
  const response = await fetch(url, { next: { revalidate: 86400 } });
  if (!response.ok) return null;
  return parseCity((await response.json()) as RawCity);
}
