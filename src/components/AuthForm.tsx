"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await api(`/api/auth/${mode}`, { username: form.get("username"), password: form.get("password") });
      // Solo se permiten redirecciones internas (evita open redirect).
      const next = params.get("next");
      router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/inicio");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const isLogin = mode === "login";
  return (
    <div className="auth">
      <h1>{isLogin ? "Bienvenido de vuelta" : "Crea tu cuenta"}</h1>
      <p className="muted">{isLogin ? "Tu progreso te espera donde lo dejaste." : "Guarda tus estrellas, logros y racha diaria."}</p>
      <form onSubmit={onSubmit} noValidate={false}>
        <div className="field">
          <label htmlFor="username">Usuario</label>
          <input id="username" name="username" autoComplete="username" required minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" />
          {!isLogin && <span className="hint-text">3 a 20 caracteres: letras, números o guion bajo.</span>}
        </div>
        <div className="field">
          <label htmlFor="password">Contraseña</label>
          <input id="password" name="password" type="password" autoComplete={isLogin ? "current-password" : "new-password"} required minLength={8} maxLength={72} />
          {!isLogin && <span className="hint-text">Mínimo 8 caracteres.</span>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={busy}>{busy ? "Un momento…" : isLogin ? "Iniciar sesión" : "Crear cuenta"}</button>
        <p className="muted">
          {isLogin ? "¿No tienes cuenta? " : "¿Ya tienes cuenta? "}
          <Link href={isLogin ? "/register" : "/login"}>{isLogin ? "Regístrate" : "Inicia sesión"}</Link>
        </p>
      </form>
    </div>
  );
}
