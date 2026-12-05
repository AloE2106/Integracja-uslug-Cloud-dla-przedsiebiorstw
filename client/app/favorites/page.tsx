"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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

  async function search() {
    setMessage("");
    try {
      const res = await fetch(`/api/locations?name=${encodeURIComponent(term)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Błąd wyszukiwania");
      setResults(data.results);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Błąd");
    }
  }

  async function add(cityId: number) {
    setMessage("");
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
    }
  }

  async function remove(id: string) {
    setMessage("");
    try {
      const res = await fetch(`/api/favorites?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Nie można usunąć");
      await loadFavorites();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Błąd");
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  if (checkingAuth) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-slate-950 p-8 text-sm text-slate-400">
        Sprawdzanie dostępu...
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Ulubione miasta</h1>
          <p>Witaj, {username || "użytkowniku"}!</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/weather"
            className="rounded bg-sky-500 px-4 py-2 text-sm font-medium text-slate-950 hover:bg-sky-400"
          >
            Sprawdź pogodę
          </Link>
          <button onClick={logout} className="rounded border px-3 py-2 text-sm">
            Wyloguj
          </button>
        </div>
      </header>

      <div className="flex gap-2">
        <input
          aria-label="Nazwa miasta"
          placeholder="Wpisz miasto"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          className="min-w-0 flex-1 rounded border p-2 text-black"
        />
        <button onClick={search} className="rounded bg-teal-700 px-4 text-white">
          Szukaj
        </button>
      </div>

      <section className="space-y-2">
        {results.map((city) => (
          <div
            key={city.id}
            className="flex items-center justify-between rounded border p-3"
          >
            <span>
              {city.cityName}, {city.country}
            </span>
            <button
              onClick={() => add(city.id)}
              className="rounded border px-3 py-1"
            >
              ♡ Dodaj
            </button>
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h2 className="text-xl font-semibold">Zapisane miasta</h2>
        {favorites.length === 0 && <p>Brak ulubionych miast.</p>}
        {favorites.map((city) => (
          <div
            key={city.id}
            className="flex items-center justify-between gap-3 rounded border p-3"
          >
            <span>
              ♥ {city.cityName}, {city.country}
            </span>
            <div className="flex items-center gap-2">
              <Link
                href={`/weather?city=${encodeURIComponent(city.cityName)}`}
                className="rounded bg-sky-500/20 px-3 py-1 text-sm font-medium text-sky-400 hover:bg-sky-500/30"
              >
                Pogoda →
              </Link>
              <button
                onClick={() => remove(city.id)}
                className="rounded border px-3 py-1 text-sm"
              >
                Usuń
              </button>
            </div>
          </div>
        ))}
      </section>

      {message && (
        <p role="alert" className="text-red-500">
          {message}
        </p>
      )}
      <p>
        <Link className="underline" href="/">
          Strona główna
        </Link>
      </p>
      <p className="text-sm opacity-70">Lokalizacje: Open-Meteo / GeoNames.</p>
    </main>
  );
}