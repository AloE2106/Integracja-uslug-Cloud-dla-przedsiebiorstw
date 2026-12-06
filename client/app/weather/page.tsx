​"use client"

import { FormEvent, useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"

type HourlyItem = {
  time: string
  temperature: number | null
  weatherCode: number | null
}

type WeatherResult = {
  cityId: number | null
  city: string
  country: string
  temperature: number | null
  apparentTemperature: number | null
  humidity: number | null
  windSpeed: number | null
  weatherCode: number | null
  tempMax: number | null
  tempMin: number | null
  timezone?: string
  hourly: HourlyItem[]
}

type FavoriteItem = {
  id: string
  cityName: string
  country?: string
}

type CitySuggestion = {
  id: number
  name: string
  admin1?: string
  country_code?: string
}

type WeatherTheme = "rain" | "snow" | "clear" | "cloudy"

const GUEST_DAILY_LIMIT = 3
const GUEST_LIMIT_STORAGE_KEY = "cloudweather_guest_searches_v1"

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10)
}

function readGuestSearchedCities(): string[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(GUEST_LIMIT_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as { date?: string; cities?: string[] }
    if (parsed.date !== getTodayKey() || !Array.isArray(parsed.cities)) {
      window.localStorage.removeItem(GUEST_LIMIT_STORAGE_KEY)
      return []
    }
    return parsed.cities
  } catch {
    return []
  }
}

function saveGuestSearchedCities(cities: string[]) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(
      GUEST_LIMIT_STORAGE_KEY,
      JSON.stringify({ date: getTodayKey(), cities })
    )
  } catch {
    // ignorujemy błędy storage (np. tryb prywatny)
  }
}

function getWeatherTheme(code: number | null): WeatherTheme {
  if (code === null) return "cloudy"
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow"
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "rain"
  if (code <= 1) return "clear"
  return "cloudy"
}

function describeWeatherCode(code: number | null): string {
  if (code === null) return "Brak opisu"
  if (code === 0) return "Bezchmurnie"
  if (code === 1) return "Głównie bezchmurnie"
  if (code <= 3) return "Częściowe zachmurzenie"
  if (code <= 48) return "Mgła"
  if (code <= 57) return "Mżawka"
  if (code <= 67) return "Deszcz"
  if (code <= 77) return "Śnieg"
  if (code <= 82) return "Przelotne opady"
  if (code <= 86) return "Opady śniegu"
  if (code >= 95) return "Burza"
  return "Zmienna pogoda"
}

function formatHour(isoTime: string, timeZone?: string): string {
  const date = new Date(isoTime)
  if (Number.isNaN(date.getTime())) return isoTime
  try {
    return date.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit", timeZone })
  } catch {
    return date.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })
  }
}

const RAIN_DROPS = [
  { left: "8%", delay: "0s", duration: "0.75s", opacity: 0.45 },
  { left: "18%", delay: "0.2s", duration: "0.85s", opacity: 0.35 },
  { left: "28%", delay: "0.45s", duration: "0.7s", opacity: 0.5 },
  { left: "39%", delay: "0.1s", duration: "0.9s", opacity: 0.3 },
  { left: "50%", delay: "0.35s", duration: "0.78s", opacity: 0.45 },
  { left: "61%", delay: "0.55s", duration: "0.82s", opacity: 0.38 },
  { left: "72%", delay: "0.15s", duration: "0.72s", opacity: 0.48 },
  { left: "82%", delay: "0.4s", duration: "0.88s", opacity: 0.35 },
  { left: "90%", delay: "0.25s", duration: "0.76s", opacity: 0.42 },
]

const SNOW_FLAKES = [
  { left: "10%", size: "6px", delay: "0s", duration: "4.8s", opacity: 0.7 },
  { left: "22%", size: "4px", delay: "1.2s", duration: "5.6s", opacity: 0.55 },
  { left: "35%", size: "7px", delay: "0.6s", duration: "4.4s", opacity: 0.75 },
  { left: "48%", size: "5px", delay: "2.1s", duration: "6s", opacity: 0.6 },
  { left: "62%", size: "6px", delay: "0.9s", duration: "5.1s", opacity: 0.68 },
  { left: "75%", size: "4px", delay: "1.7s", duration: "5.8s", opacity: 0.5 },
  { left: "85%", size: "7px", delay: "0.3s", duration: "4.7s", opacity: 0.72 },
]

const CLOUD_LAYERS = [
  { top: "12%", left: "6%", width: "165px", duration: "28s", delay: "0s", opacity: 0.14 },
  { top: "30%", left: "42%", width: "195px", duration: "36s", delay: "-9s", opacity: 0.11 },
  { top: "52%", left: "18%", width: "175px", duration: "32s", delay: "-16s", opacity: 0.12 },
]

export default function WeatherPage() {
  const router = useRouter()
  const [username, setUsername] = useState<string | null>(null)
  const [checkingSession, setCheckingSession] = useState(true)

  const [query, setQuery] = useState("Katowice")
  const [cities, setCities] = useState<CitySuggestion[]>([])
  const [weather, setWeather] = useState<WeatherResult | null>(null)
  const [favorites, setFavorites] = useState<FavoriteItem[]>([])
  const [savingFavorite, setSavingFavorite] = useState(false)
  const [guestSearchedCities, setGuestSearchedCities] = useState<string[]>([])
  const [loadingWeather, setLoadingWeather] = useState(false)
  const [error, setError] = useState("")
  const [guestNotice, setGuestNotice] = useState("")
  const [limitReached, setLimitReached] = useState(false)

  const isGuest = !checkingSession && !username
  const remainingGuestSearches = Math.max(0, GUEST_DAILY_LIMIT - guestSearchedCities.length)

  async function loadFavoritesFromApi() {
    try {
      const res = await fetch("/api/favorites", { cache: "no-store" })
      if (!res.ok) return
      const data = await res.json()
      if (Array.isArray(data.favorites)) {
        setFavorites(data.favorites)
      }
    } catch {
      // zostawiamy pustą listę przy braku połączenia z backendem
    }
  }

  useEffect(() => {
    setGuestSearchedCities(readGuestSearchedCities())
  }, [])

  useEffect(() => {
    let active = true
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" })
        if (!active) return
        if (res.ok) {
          const data = await res.json()
          const loggedUser = data.user?.username ?? null
          setUsername(loggedUser)
          setLimitReached(false)
          if (loggedUser) {
            await loadFavoritesFromApi()
          }
        } else {
          setUsername(null)
          setFavorites([])
        }
      } catch {
        if (active) {
          setUsername(null)
          setFavorites([])
        }
      } finally {
        if (active) setCheckingSession(false)
      }
    }
    void loadSession()
    return () => {
      active = false
    }
  }, [])

  // Funkcja wyszukująca podpowiedzi miast (Open-Meteo Geocoding API)
  async function searchCitySuggestions(searchVal: string) {
    if (searchVal.length <= 2) {
      setCities([])
      return
    }

    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          searchVal
        )}&count=20&language=en&format=json`
      )
      const data = await res.json()
      if (data && Array.isArray(data.results)) {
        setCities(data.results)
      } else {
        setCities([])
      }
    } catch {
      setCities([])
    }
  }

  // Funkcja pobierająca pogodę dla wybranej nazwy miasta
  async function fetchWeatherForCity(cityName: string, countAgainstGuestLimit = true) {
    const trimmed = cityName.trim()
    if (!trimmed) return

    const normalized = trimmed.toLowerCase()

    if (isGuest && countAgainstGuestLimit) {
      const currentSearched = readGuestSearchedCities()
      const alreadyCounted = currentSearched.includes(normalized)

      if (!alreadyCounted && currentSearched.length >= GUEST_DAILY_LIMIT) {
        setGuestSearchedCities(currentSearched)
        setLimitReached(true)
        setError("")
        setGuestNotice("")
        return
      }
    }

    setError("")
    setGuestNotice("")
    setLimitReached(false)
    setLoadingWeather(true)

    try {
      const res = await fetch(`/api/weather?city=${encodeURIComponent(trimmed)}`, {
        cache: "no-store",
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? "Nie udało się pobrać pogody.")
        return
      }

      setWeather(data)

      if (isGuest && countAgainstGuestLimit) {
        const currentSearched = readGuestSearchedCities()
        const resolvedKey = String(data.city ?? trimmed).trim().toLowerCase()
        const nextSearched = currentSearched.includes(resolvedKey)
          ? currentSearched
          : [...currentSearched, resolvedKey]
        saveGuestSearchedCities(nextSearched)
        setGuestSearchedCities(nextSearched)
      }
    } catch {
      setError("Błąd połączenia z serwerem.")
    } finally {
      setLoadingWeather(false)
    }
  }

  // Kliknięcie miasta z listy podpowiedzi
  function handleSelectCity(item: CitySuggestion) {
    setCities([])
    setQuery(item.name)
    void fetchWeatherForCity(item.name, true)
  }

  useEffect(() => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null
    const initialCity = params?.get("city")?.trim() || "Katowice"
    setQuery(initialCity)
    void fetchWeatherForCity(initialCity, false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setCities([])
    void fetchWeatherForCity(query, true)
  }

  const matchedFavorite = weather
    ? favorites.find(
        (fav) =>
          (weather.cityId !== null && fav.id === String(weather.cityId)) ||
          fav.cityName.toLowerCase() === weather.city.toLowerCase()
      )
    : undefined

  async function handleToggleFavorite() {
    if (!weather) return

    if (isGuest) {
      setGuestNotice("Tylko zalogowany użytkownik może dodawać miasta do ulubionych.")
      return
    }

    setError("")
    setGuestNotice("")
    setSavingFavorite(true)

    try {
      if (matchedFavorite) {
        const res = await fetch(`/api/favorites?id=${encodeURIComponent(matchedFavorite.id)}`, {
          method: "DELETE",
        })
        const data = await res.json()
        if (!res.ok) {
          setError(data.error ?? "Nie udało się usunąć miasta z ulubionych.")
          return
        }
      } else {
        if (weather.cityId === null) {
          setError("Brak identyfikatora miasta do zapisania.")
          return
        }
        const res = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ cityId: weather.cityId }),
        })
        const data = await res.json()
        if (!res.ok) {
          setError(data.error ?? "Nie udało się dodać miasta do ulubionych.")
          return
        }
      }

      await loadFavoritesFromApi()
    } catch {
      setError("Błąd połączenia przy zapisie ulubionych.")
    } finally {
      setSavingFavorite(false)
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" })
    setUsername(null)
    setFavorites([])
    router.replace("/")
    router.refresh()
  }

  const isCurrentFavorite = Boolean(matchedFavorite)
  const theme = weather ? getWeatherTheme(weather.weatherCode) : "cloudy"

  const cardGradientClass =
    theme === "rain"
      ? "from-slate-900 via-sky-950 to-indigo-950 border-sky-400/25"
      : theme === "snow"
        ? "from-slate-800 via-slate-900 to-sky-950 border-sky-200/25"
        : theme === "clear"
          ? "from-sky-900/80 via-slate-900 to-indigo-950 border-amber-300/25"
          : "from-slate-800/90 via-slate-900 to-indigo-950/90 border-white/15"

  return (
    <main className="relative isolate min-h-svh overflow-x-clip px-4 py-8 text-white sm:px-8">
      {/* Tło przyklejone do viewportu - gradient pozostaje widoczny po przewinięciu strony (niezależnie od motywu jasny/ciemny) */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-slate-950 bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950" />
      <style jsx>{`
        @keyframes iosRainFall {
          0% {
            transform: translate3d(0, -24px, 0);
          }
          100% {
            transform: translate3d(-12px, 380px, 0);
          }
        }
        @keyframes iosSnowFall {
          0% {
            transform: translate3d(0, -20px, 0);
          }
          50% {
            transform: translate3d(10px, 180px, 0);
          }
          100% {
            transform: translate3d(-8px, 380px, 0);
          }
        }
        @keyframes iosCloudDrift {
          0% {
            transform: translate3d(-12px, 0, 0);
          }
          50% {
            transform: translate3d(14px, 2px, 0);
          }
          100% {
            transform: translate3d(-12px, 0, 0);
          }
        }
        .ios-rain-drop {
          animation: iosRainFall linear infinite;
        }
        .ios-snow-flake {
          animation: iosSnowFall ease-in-out infinite;
        }
        .ios-cloud-drift {
          animation: iosCloudDrift ease-in-out infinite;
        }
      `}</style>

      <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-32 h-[28rem] w-[28rem] rounded-full bg-indigo-500/20 blur-3xl" />

      <div className="relative mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-white/[0.06] px-6 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-300">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <path d="M7.5 18.5h9a4 4 0 0 0 .4-8A5.5 5.5 0 0 0 6.2 9a4.8 4.8 0 0 0 1.3 9.5Z" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <div>
              <span className="text-lg font-semibold tracking-tight">Cloud<span className="text-sky-300">Weather</span></span>
              {!checkingSession && (
                <span className="ml-3 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
                  {username
                    ? `Użytkownik: ${username}`
                    : `Tryb gościa (${remainingGuestSearches}/${GUEST_DAILY_LIMIT} wyszukiwań)`}
                </span>
              )}
            </div>
          </div>

          {!checkingSession && (
            username ? (
              <div className="flex items-center gap-2.5">
                <Link
                  href="/favorites"
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-sky-400/30 bg-sky-400/10 px-4 text-sm font-medium text-sky-200 transition hover:bg-sky-400/20"
                >
                  ★ Ulubione ({favorites.length})
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 px-3.5 text-sm text-white transition hover:bg-white/10"
                >
                  Wyloguj
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2.5">
                <Link href="/" className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 bg-transparent px-4 text-sm text-white hover:bg-white/10 hover:text-white">
                  Zaloguj się
                </Link>
                <Link href="/register" className="inline-flex h-10 items-center justify-center rounded-xl bg-sky-400 px-4 text-sm font-semibold text-slate-950 hover:bg-sky-300">
                  Rejestracja
                </Link>
              </div>
            )
          )}
        </header>

        <section className="relative z-20 rounded-3xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-xl sm:p-6">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row relative">
            <div className="relative flex-1">
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  const val = e.target.value
                  setQuery(val)
                  void searchCitySuggestions(val)
                }}
                placeholder="Wpisz miasto, np. Warszawa, Zakopane, Gdańsk..."
                className="h-12 w-full rounded-2xl border border-white/10 bg-slate-900/75 px-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
              />

              {/* Lista podpowiedzi miast */}
              {cities.length > 0 && query.length > 2 && (
                <ul className="absolute left-0 right-0 top-14 z-50 max-h-60 overflow-y-auto rounded-2xl border border-white/15 bg-slate-900/95 p-2 shadow-2xl backdrop-blur-xl">
                  {cities.map((item) => (
                    <li
                      key={item.id}
                      onClick={() => handleSelectCity(item)}
                      className="flex cursor-pointer items-center justify-between rounded-xl px-3 py-2.5 transition hover:bg-white/10"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-white">{item.name}</span>
                        {item.admin1 && <span className="text-xs text-slate-400">({item.admin1})</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        {item.country_code && (
                          <span className="text-xs font-semibold uppercase text-sky-300">{item.country_code}</span>
                        )}
                        {item.country_code && (
                          <img
                            src={`https://flagsapi.com/${item.country_code}/shiny/16.png`}
                            alt="flag"
                            className="h-4 w-4 rounded-sm object-cover"
                          />
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <Button
              type="submit"
              disabled={loadingWeather}
              className="h-12 rounded-2xl bg-sky-400 px-6 text-sm font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-50"
            >
              {loadingWeather ? "Szukam…" : "Szukaj"}
            </Button>
          </form>

          {isGuest && !limitReached && (
            <p className="mt-3 text-xs text-slate-400">
              W trybie gościa możesz sprawdzić maksymalnie <strong className="text-slate-200">{GUEST_DAILY_LIMIT} miasta dziennie</strong>. Pozostało: <strong className="text-sky-300">{remainingGuestSearches}</strong>.
            </p>
          )}

          {limitReached && (
            <div
              role="alert"
              className="mt-4 flex flex-col justify-between gap-4 rounded-2xl border border-rose-400/35 bg-rose-500/10 p-4 text-sm text-rose-100 sm:flex-row sm:items-center"
            >
              <div>
                <p className="font-semibold text-rose-200">
                  Wykorzystano dzienny limit wyszukiwań ({GUEST_DAILY_LIMIT}/{GUEST_DAILY_LIMIT}) dla konta gościa.
                </p>
                <p className="mt-1 text-xs text-rose-200/80">
                  Załóż darmowe konto lub zaloguj się, aby wyszukiwać miasta bez limitu i zapisywać ulubione lokalizacje.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  type="button"
                  onClick={() => router.push("/register")}
                  className="h-9 rounded-xl bg-sky-400 px-4 text-xs font-semibold text-slate-950 hover:bg-sky-300"
                >
                  Załóż konto
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.push("/")}
                  className="h-9 rounded-xl border-white/20 bg-transparent px-3.5 text-xs text-white hover:bg-white/10 hover:text-white"
                >
                  Zaloguj się
                </Button>
              </div>
            </div>
          )}

          {error && (
            <p role="alert" className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300">
              {error}
            </p>
          )}

          {guestNotice && (
            <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
              <span>{guestNotice}</span>
              <Button
                type="button"
                onClick={() => router.push("/")}
                className="h-9 rounded-lg bg-sky-400 px-4 text-xs font-semibold text-slate-950 hover:bg-sky-300"
              >
                Zaloguj się
              </Button>
            </div>
          )}
        </section>

        {weather && (
          <section
            className={`relative z-10 overflow-hidden rounded-[2rem] border bg-gradient-to-b p-6 shadow-2xl backdrop-blur-2xl sm:p-8 ${cardGradientClass}`}
          >
            {theme === "clear" && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-amber-300/25 blur-2xl"
              />
            )}

            {theme === "cloudy" && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
                {CLOUD_LAYERS.map((cloud, index) => (
                  <svg
                    key={index}
                    viewBox="0 0 240 100"
                    fill="none"
                    overflow="visible"
                    className="ios-cloud-drift absolute max-w-[42%] overflow-visible text-white"
                    style={{
                      top: cloud.top,
                      left: cloud.left,
                      width: cloud.width,
                      opacity: cloud.opacity,
                      animationDuration: cloud.duration,
                      animationDelay: cloud.delay,
                    }}
                  >
                    <g fill="currentColor">
                      <circle cx="72" cy="62" r="26" />
                      <circle cx="114" cy="46" r="34" />
                      <circle cx="160" cy="58" r="28" />
                      <circle cx="190" cy="68" r="18" />
                      <rect x="52" y="62" width="154" height="24" rx="12" />
                    </g>
                  </svg>
                ))}
              </div>
            )}

            {theme === "rain" && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
                {RAIN_DROPS.map((drop, index) => (
                  <span
                    key={index}
                    className="ios-rain-drop absolute top-0 h-6 w-[1.5px] rounded-full bg-sky-200"
                    style={{
                      left: drop.left,
                      opacity: drop.opacity,
                      animationDelay: drop.delay,
                      animationDuration: drop.duration,
                    }}
                  />
                ))}
              </div>
            )}

            {theme === "snow" && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[2rem]">
                {SNOW_FLAKES.map((flake, index) => (
                  <span
                    key={index}
                    className="ios-snow-flake absolute top-0 rounded-full bg-white"
                    style={{
                      left: flake.left,
                      width: flake.size,
                      height: flake.size,
                      opacity: flake.opacity,
                      animationDelay: flake.delay,
                      animationDuration: flake.duration,
                    }}
                  />
                ))}
              </div>
            )}

            <div className="relative z-10">
              <div className="flex items-start justify-between gap-4">
                <div className="mx-auto text-center sm:mx-0 sm:text-left">
                  <p className="text-xs font-medium uppercase tracking-widest text-white/60">
                    {weather.country}
                  </p>
                  <h1 className="mt-0.5 text-3xl font-semibold tracking-tight text-white">
                    {weather.city}
                  </h1>
                  <div className="mt-1 text-6xl font-light tracking-tighter text-white sm:text-7xl">
                    {weather.temperature !== null ? `${Math.round(weather.temperature)}°` : "—"}
                  </div>
                  <p className="mt-1 text-base font-medium text-sky-200">
                    {describeWeatherCode(weather.weatherCode)}
                  </p>
                  <p className="mt-0.5 text-xs text-white/70">
                    Maks.: {weather.tempMax !== null ? `${Math.round(weather.tempMax)}°` : "—"} · Min.:{" "}
                    {weather.tempMin !== null ? `${Math.round(weather.tempMin)}°` : "—"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleToggleFavorite}
                  disabled={savingFavorite}
                  aria-disabled={isGuest}
                  className={`shrink-0 rounded-2xl border px-3.5 py-2 text-xs font-medium transition sm:text-sm ${
                    isGuest
                      ? "cursor-not-allowed border-white/10 bg-white/5 text-white/40"
                      : isCurrentFavorite
                        ? "border-amber-300/50 bg-amber-300/20 text-amber-200 hover:bg-amber-300/30"
                        : "border-white/15 bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  {isGuest
                    ? "☆ Tylko po zalogowaniu"
                    : savingFavorite
                      ? "Zapisuję…"
                      : isCurrentFavorite
                        ? "★ W ulubionych"
                        : "☆ Ulubione"}
                </button>
              </div>

              {weather.hourly.length > 0 && (
                <div className="mt-7 rounded-2xl border border-white/10 bg-black/25 p-4 backdrop-blur-md">
                  <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-white/60">
                    Prognoza godzinowa
                  </p>
                  <div className="flex gap-4 overflow-x-auto pb-1">
                    {weather.hourly.map((slot, idx) => (
                      <div
                        key={slot.time}
                        className="flex w-[84px] shrink-0 flex-col items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-2 py-2.5 text-center"
                      >
                        <span className="text-xs font-medium text-white/80">
                          {idx === 0 ? "Teraz" : formatHour(slot.time, weather.timezone)}
                        </span>
                        <span className="break-words text-xs leading-tight text-sky-200">
                          {describeWeatherCode(slot.weatherCode)}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          {slot.temperature !== null ? `${Math.round(slot.temperature)}°` : "—"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-4 grid grid-cols-3 gap-3">
                <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 backdrop-blur-md">
                  <p className="text-[11px] uppercase tracking-wider text-white/60">Odczuwalna</p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {weather.apparentTemperature !== null ? `${Math.round(weather.apparentTemperature)}°C` : "—"}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 backdrop-blur-md">
                  <p className="text-[11px] uppercase tracking-wider text-white/60">Wilgotność</p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {weather.humidity !== null ? `${weather.humidity}%` : "—"}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5 backdrop-blur-md">
                  <p className="text-[11px] uppercase tracking-wider text-white/60">Wiatr</p>
                  <p className="mt-1 text-lg font-semibold text-white">
                    {weather.windSpeed !== null ? `${Math.round(weather.windSpeed)} km/h` : "—"}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {!isGuest && favorites.length > 0 && (
          <section className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Ulubione miasta
              </h2>
              <Link href="/favorites" className="text-xs text-sky-300 hover:underline">
                Zarządzaj listą →
              </Link>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {favorites.map((fav) => (
                <button
                  key={fav.id}
                  type="button"
                  onClick={() => {
                    setQuery(fav.cityName)
                    void fetchWeatherForCity(fav.cityName, false)
                  }}
                  className="rounded-xl border border-sky-400/30 bg-sky-400/10 px-3.5 py-1.5 text-sm font-medium text-sky-200 transition hover:bg-sky-400/20"
                >
                  ★ {fav.cityName}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}