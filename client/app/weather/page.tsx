"use client"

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
  city: string
  country: string
  temperature: number | null
  apparentTemperature: number | null
  humidity: number | null
  windSpeed: number | null
  weatherCode: number | null
  tempMax: number | null
  tempMin: number | null
  hourly: HourlyItem[]
}

type WeatherTheme = "rain" | "snow" | "clear" | "cloudy"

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

function formatHour(isoTime: string): string {
  const date = new Date(isoTime)
  if (Number.isNaN(date.getTime())) return isoTime
  return date.toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" })
}

const RAIN_DROPS = [
  { left: "7%", delay: "0s", duration: "0.75s", opacity: 0.45 },
  { left: "16%", delay: "0.2s", duration: "0.85s", opacity: 0.35 },
  { left: "26%", delay: "0.45s", duration: "0.7s", opacity: 0.5 },
  { left: "37%", delay: "0.1s", duration: "0.9s", opacity: 0.3 },
  { left: "48%", delay: "0.35s", duration: "0.78s", opacity: 0.45 },
  { left: "59%", delay: "0.55s", duration: "0.82s", opacity: 0.38 },
  { left: "70%", delay: "0.15s", duration: "0.72s", opacity: 0.48 },
  { left: "81%", delay: "0.4s", duration: "0.88s", opacity: 0.35 },
  { left: "91%", delay: "0.25s", duration: "0.76s", opacity: 0.42 },
]

const SNOW_FLAKES = [
  { left: "9%", size: "6px", delay: "0s", duration: "4.8s", opacity: 0.7 },
  { left: "21%", size: "4px", delay: "1.2s", duration: "5.6s", opacity: 0.55 },
  { left: "34%", size: "7px", delay: "0.6s", duration: "4.4s", opacity: 0.75 },
  { left: "47%", size: "5px", delay: "2.1s", duration: "6s", opacity: 0.6 },
  { left: "61%", size: "6px", delay: "0.9s", duration: "5.1s", opacity: 0.68 },
  { left: "74%", size: "4px", delay: "1.7s", duration: "5.8s", opacity: 0.5 },
  { left: "86%", size: "7px", delay: "0.3s", duration: "4.7s", opacity: 0.72 },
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
  const [weather, setWeather] = useState<WeatherResult | null>(null)
  const [favorites, setFavorites] = useState<string[]>(["Katowice"])
  const [loadingWeather, setLoadingWeather] = useState(false)
  const [error, setError] = useState("")
  const [guestNotice, setGuestNotice] = useState("")

  const isGuest = !checkingSession && !username

  useEffect(() => {
    let active = true
    async function loadSession() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" })
        if (!active) return
        if (res.ok) {
          const data = await res.json()
          setUsername(data.user?.username ?? null)
        } else {
          setUsername(null)
        }
      } catch {
        if (active) setUsername(null)
      } finally {
        if (active) setCheckingSession(false)
      }
    }
    loadSession()
    return () => {
      active = false
    }
  }, [])

  async function searchCity(cityName: string) {
    const trimmed = cityName.trim()
    if (!trimmed) return

    setError("")
    setGuestNotice("")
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
    } catch {
      setError("Błąd połączenia z serwerem.")
    } finally {
      setLoadingWeather(false)
    }
  }

  useEffect(() => {
    searchCity("Katowice")
  }, [])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    searchCity(query)
  }

  function handleToggleFavorite(cityName: string) {
    if (isGuest) {
      setGuestNotice("Tylko zalogowany użytkownik może dodawać miasta do ulubionych.")
      return
    }

    setGuestNotice("")
    setFavorites((prev) =>
      prev.includes(cityName) ? prev.filter((item) => item !== cityName) : [...prev, cityName]
    )
  }

  const isCurrentFavorite = weather ? favorites.includes(weather.city) : false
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
    <main className="relative min-h-svh overflow-hidden bg-slate-950 px-4 py-8 text-white sm:px-8">
      <style jsx>{`
        @keyframes iosRainFall {
          0% {
            transform: translate3d(0, -24px, 0);
          }
          100% {
            transform: translate3d(-12px, 420px, 0);
          }
        }
        @keyframes iosSnowFall {
          0% {
            transform: translate3d(0, -20px, 0);
          }
          50% {
            transform: translate3d(14px, 200px, 0);
          }
          100% {
            transform: translate3d(-10px, 420px, 0);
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
                  {username ? `Użytkownik: ${username}` : "Tryb gościa"}
                </span>
              )}
            </div>
          </div>

          {!username && (
            <div className="flex items-center gap-2.5">
              <Link href="/" className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 bg-transparent px-4 text-sm text-white hover:bg-white/10 hover:text-white">
                Zaloguj się
              </Link>
              <Link href="/register" className="inline-flex h-10 items-center justify-center rounded-xl bg-sky-400 px-4 text-sm font-semibold text-slate-950 hover:bg-sky-300">
                Rejestracja
              </Link>
            </div>
          )}
        </header>

        <section className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-xl sm:p-6">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Wpisz miasto, np. Warszawa, Zakopane, Gdańsk..."
              className="h-12 flex-1 rounded-2xl border border-white/10 bg-slate-900/75 px-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
            />
            <Button
              type="submit"
              disabled={loadingWeather}
              className="h-12 rounded-2xl bg-sky-400 px-6 text-sm font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-50"
            >
              {loadingWeather ? "Szukam…" : "Szukaj"}
            </Button>
          </form>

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
            className={`relative overflow-hidden rounded-[2rem] border bg-gradient-to-b p-6 shadow-2xl backdrop-blur-2xl sm:p-8 ${cardGradientClass}`}
          >
            {theme === "clear" && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-14 h-56 w-56 rounded-full bg-amber-300/25 blur-2xl"
              />
            )}

            {theme === "cloudy" && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                {CLOUD_LAYERS.map((cloud, index) => (
                  <svg
                    key={index}
                    viewBox="0 0 240 90"
                    fill="none"
                    className="ios-cloud-drift absolute text-white"
                    style={{
                      top: cloud.top,
                      left: cloud.left,
                      width: cloud.width,
                      opacity: cloud.opacity,
                      animationDuration: cloud.duration,
                      animationDelay: cloud.delay,
                    }}
                  >
                    <path
                      d="M52 74h136a26 26 0 0 0 2.5-51.9A38 38 0 0 0 116 14a32 32 0 0 0-60.4 10.6A24.5 24.5 0 0 0 52 74Z"
                      fill="currentColor"
                    />
                  </svg>
                ))}
              </div>
            )}

            {theme === "rain" && (
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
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
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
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
                  onClick={() => handleToggleFavorite(weather.city)}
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
                        className="flex min-w-[62px] flex-col items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-2.5 py-2.5 text-center"
                      >
                        <span className="text-xs font-medium text-white/80">
                          {idx === 0 ? "Teraz" : formatHour(slot.time)}
                        </span>
                        <span className="text-xs text-sky-200">
                          {describeWeatherCode(slot.weatherCode).split(" ")[0]}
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
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Ulubione miasta
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {favorites.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => {
                    setQuery(city)
                    searchCity(city)
                  }}
                  className="rounded-xl border border-sky-400/30 bg-sky-400/10 px-3.5 py-1.5 text-sm font-medium text-sky-200 transition hover:bg-sky-400/20"
                >
                  ★ {city}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}