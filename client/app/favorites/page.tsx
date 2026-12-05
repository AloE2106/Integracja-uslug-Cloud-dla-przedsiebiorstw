"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type City = { id: number; cityName: string; country: string };
type Favorite = {
  id: string;
  cityName: string;
  country: string;
  latitude: number;
  longitude: number;
};

export default function FavoritesPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [username, setUsername] = useState("");
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<City[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | number | null>(null);
  const [message, setMessage] = useState("");

  async function loadFavorites() {
    const res = await fetch("/api/favorites", { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Błąd pobierania ulubionych");
    setFavorites(data.favorites);
  }

  useEffect(() => {
    let active = true;

    async function init() {
      try {
        const res = await fetch("/api/auth/me", { cache: "no-store" });
        if (!active) return;

        if (res.status === 401) {
          router.replace("/");
          return;
        }
        if (!res.ok) throw new Error("Nie można sprawdzić konta");

        const data = await res.json();
        if (!active) return;

        setUsername(data.user.username);
        await loadFavorites();
        if (active) setCheckingAuth(false);
      } catch (error) {
        if (!active) return;
        setMessage(error instanceof Error ? error.message : "Błąd");
        setCheckingAuth(false);
      }
    }

    void init();
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!term.trim()) return;

    setMessage("");
    setSearching(true);
    try {
      const res = await fetch(`/api/locations?name=${encodeURIComponent(term.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Błąd wyszukiwania");
      setResults(data.results);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Błąd");
    } finally {
      setSearching(false);
    }
  }

  async function add(cityId: number) {
    setMessage("");
    setBusyId(cityId);
    try {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cityId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Nie można dodać");
      await loadFavorites();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Błąd");
    } finally {
      setBusyId(null);
    }
  }

  async function remove(id: string) {
    setMessage("");
    setBusyId(id);
    try {
      const res = await fetch(`/api/favorites?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Nie można usunąć");
      await loadFavorites();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Błąd");
    } finally {
      setBusyId(null);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  if (checkingAuth) {
    return (
      <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-slate-950 p-8 text-sm text-slate-400">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl"
        />
        Sprawdzanie dostępu...
      </main>
    );
  }

  const savedIds = new Set(favorites.map((fav) => fav.id));

  return (
    <main className="relative min-h-svh overflow-x-clip bg-slate-950 px-4 py-8 text-white sm:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 -top-40 h-96 w-96 rounded-full bg-sky-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-48 -right-32 h-[28rem] w-[28rem] rounded-full bg-indigo-500/20 blur-3xl"
      />

      <div className="relative mx-auto max-w-3xl space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/10 bg-white/[0.06] px-6 py-4 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-400/15 text-sky-300">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                <path
                  d="M7.5 18.5h9a4 4 0 0 0 .4-8A5.5 5.5 0 0 0 6.2 9a4.8 4.8 0 0 0 1.3 9.5Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <span className="text-lg font-semibold tracking-tight">
                Cloud<span className="text-sky-300">Weather</span>
              </span>
              <span className="ml-3 rounded-full border border-sky-400/30 bg-sky-400/10 px-2.5 py-0.5 text-xs font-medium text-sky-300">
                {username || "Użytkownik"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/weather"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-sky-400 px-4 text-sm font-semibold text-slate-950 transition hover:bg-sky-300"
            >
              Sprawdź pogodę
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-white/15 px-3.5 text-sm text-white transition hover:bg-white/10"
            >
              Wyloguj
            </button>
          </div>
        </header>

        <section className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-xl">
          <div className="mb-4">
            <h1 className="text-2xl font-semibold tracking-tight text-white">Ulubione miasta</h1>
            <p className="mt-1 text-sm text-slate-400">
              Wyszukaj lokalizację i zapisz ją na swoim koncie, aby szybko sprawdzać pogodę.
            </p>
          </div>

          <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
            <input
              aria-label="Nazwa miasta"
              placeholder="Wpisz miasto, np. Kraków, Gdańsk, Rzym..."
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              className="h-12 min-w-0 flex-1 rounded-2xl border border-white/10 bg-slate-900/75 px-4 text-sm text-white outline-none transition placeholder:text-slate-500 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20"
            />
            <Button
              type="submit"
              disabled={searching}
              className="h-12 rounded-2xl bg-sky-400 px-6 text-sm font-semibold text-slate-950 hover:bg-sky-300 disabled:opacity-50"
            >
              {searching ? "Szukam…" : "Szukaj"}
            </Button>
          </form>

          {message && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm text-red-300"
            >
              {message}
            </p>
          )}

          {results.length > 0 && (
            <div className="mt-5 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Wyniki wyszukiwania
              </p>
              <div className="space-y-2">
                {results.map((city) => {
                  const isSaved = savedIds.has(String(city.id));
                  return (
                    <div
                      key={city.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-slate-900/65 px-4 py-3"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{city.cityName}</p>
                        <p className="text-xs text-slate-400">{city.country}</p>
                      </div>

                      <button
                        type="button"
                        disabled={isSaved || busyId === city.id}
                        onClick={() => add(city.id)}
                        className={`rounded-xl border px-3.5 py-1.5 text-xs font-medium transition ${
                          isSaved
                            ? "cursor-default border-amber-300/40 bg-amber-300/15 text-amber-200"
                            : "border-white/15 bg-white/10 text-white hover:border-sky-400/50 hover:bg-sky-400/15 hover:text-sky-200 disabled:opacity-50"
                        }`}
                      >
                        {isSaved
                          ? "★ W ulubionych"
                          : busyId === city.id
                            ? "Dodawanie…"
                            : "☆ Dodaj do ulubionych"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold tracking-tight text-white">Zapisane miasta</h2>
            <span className="rounded-full border border-white/10 bg-slate-900/70 px-3 py-0.5 text-xs text-slate-300">
              {favorites.length}
            </span>
          </div>

          {favorites.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-slate-900/40 px-5 py-8 text-center">
              <p className="text-sm font-medium text-slate-300">Brak ulubionych miast</p>
              <p className="mt-1 text-xs text-slate-400">
                Użyj wyszukiwarki powyżej, aby dodać pierwszą lokalizację.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {favorites.map((city) => (
                <article
                  key={city.id}
                  className="flex flex-col justify-between rounded-2xl border border-white/10 bg-slate-900/70 p-4 transition hover:border-sky-400/35"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-white">
                        <span className="mr-1.5 text-amber-300">★</span>
                        {city.cityName}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400">{city.country}</p>
                    </div>
                    <span className="rounded-lg bg-white/[0.05] px-2 py-1 text-[11px] text-slate-400">
                      {city.latitude.toFixed(2)}°, {city.longitude.toFixed(2)}°
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                    <Link
                      href={`/weather?city=${encodeURIComponent(city.cityName)}`}
                      className="rounded-xl bg-sky-400/15 px-3 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-400/25"
                    >
                      Pogoda →
                    </Link>
                    <button
                      type="button"
                      disabled={busyId === city.id}
                      onClick={() => remove(city.id)}
                      className="rounded-xl border border-white/10 px-3 py-1.5 text-xs text-slate-300 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200 disabled:opacity-50"
                    >
                      {busyId === city.id ? "Usuwanie…" : "Usuń"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-2 px-2 text-xs text-slate-500">
          <Link className="text-slate-400 transition hover:text-sky-300" href="/">
            ← Strona główna
          </Link>
          <span>Lokalizacje: Open-Meteo / GeoNames</span>
        </footer>
      </div>
    </main>
  );
}