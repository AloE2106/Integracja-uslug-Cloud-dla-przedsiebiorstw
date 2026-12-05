"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Błąd logowania");
      router.push("/favorites");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Błąd");
    } finally { setLoading(false); }
  }

  return (
    <main className="mx-auto max-w-md space-y-5 p-8">
      <h1 className="text-3xl font-semibold">Logowanie</h1>
      <form className="space-y-4" onSubmit={submit}>
        <label className="block">E-mail
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded border p-2 text-black" autoComplete="email" />
        </label>
        <label className="block">Hasło
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded border p-2 text-black" autoComplete="current-password" />
        </label>
        <button disabled={loading} className="w-full rounded bg-teal-700 p-3 text-white disabled:opacity-50">{loading ? "Logowanie…" : "Zaloguj się"}</button>
      </form>
      {message && <p role="alert" className="text-red-500">{message}</p>}
      <p>Nie masz konta? <Link className="underline" href="/register">Zarejestruj się</Link></p>
      <p><Link className="underline" href="/">Strona główna</Link></p>
    </main>
  );
}
