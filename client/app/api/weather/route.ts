import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"

export async function GET(req: NextRequest) {
  const rawCity = req.nextUrl.searchParams.get("city")?.trim() ?? ""
  if (!rawCity || rawCity.length > 100) {
    return NextResponse.json({ error: "Podaj nazwę miasta." }, { status: 400 })
  }

  try {
    const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search")
    geoUrl.searchParams.set("name", rawCity)
    geoUrl.searchParams.set("count", "1")
    geoUrl.searchParams.set("language", "pl")
    geoUrl.searchParams.set("format", "json")

    const geoRes = await fetch(geoUrl.toString(), { cache: "no-store" })
    if (!geoRes.ok) {
      return NextResponse.json({ error: "Nie udało się wyszukać miasta." }, { status: 502 })
    }

    const geoData = await geoRes.json()
    const place = geoData.results?.[0]
    if (!place) {
      return NextResponse.json({ error: "Nie znaleziono takiego miasta." }, { status: 404 })
    }

    const weatherUrl = new URL("https://api.open-meteo.com/v1/forecast")
    weatherUrl.searchParams.set("latitude", String(place.latitude))
    weatherUrl.searchParams.set("longitude", String(place.longitude))
    weatherUrl.searchParams.set(
      "current",
      "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code"
    )
    weatherUrl.searchParams.set("hourly", "temperature_2m,weather_code")
    weatherUrl.searchParams.set("daily", "temperature_2m_max,temperature_2m_min")
    weatherUrl.searchParams.set("forecast_days", "2")
    weatherUrl.searchParams.set("timezone", "auto")
    // Czas jako UNIX (UTC) - jednoznaczny niezależnie od strefy serwera/przeglądarki
    weatherUrl.searchParams.set("timeformat", "unixtime")

    const weatherRes = await fetch(weatherUrl.toString(), { cache: "no-store" })
    if (!weatherRes.ok) {
      return NextResponse.json({ error: "Nie udało się pobrać odczytów pogody." }, { status: 502 })
    }

    const weatherData = await weatherRes.json()
    const current = weatherData.current

    const times: string[] = ((weatherData.hourly?.time ?? []) as number[]).map((sec) =>
      new Date(sec * 1000).toISOString()
    )
    const timezone: string = weatherData.timezone ?? "UTC"
    const temps: number[] = weatherData.hourly?.temperature_2m ?? []
    const codes: number[] = weatherData.hourly?.weather_code ?? []

    const nowMs = Date.now()
    const hourly = times
      .map((time, idx) => ({
        time,
        temperature: temps[idx] ?? null,
        weatherCode: codes[idx] ?? null,
      }))
      .filter((item) => new Date(item.time).getTime() >= nowMs - 30 * 60 * 1000)
      .slice(0, 8)

    return NextResponse.json({
      cityId: typeof place.id === "number" ? place.id : null,
      city: place.name,
      country: place.country ?? "",
      temperature: current?.temperature_2m ?? null,
      apparentTemperature: current?.apparent_temperature ?? null,
      humidity: current?.relative_humidity_2m ?? null,
      windSpeed: current?.wind_speed_10m ?? null,
      weatherCode: current?.weather_code ?? null,
      tempMax: weatherData.daily?.temperature_2m_max?.[0] ?? null,
      tempMin: weatherData.daily?.temperature_2m_min?.[0] ?? null,
      timezone,
      hourly,
    })
  } catch {
    return NextResponse.json({ error: "Błąd połączenia z serwisem pogodowym." }, { status: 500 })
  }
}