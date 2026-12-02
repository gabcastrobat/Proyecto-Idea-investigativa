"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/client";

export function FriendsPanel({ friends }: { friends: { username: string }[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(username: string, method: "POST" | "DELETE") {
    setBusy(true);
    setMsg(null);
    try {
      await api("/api/friends", { username }, method);
      setMsg({ ok: true, text: method === "POST" ? `Agregaste a ${username}.` : `Quitaste a ${username}.` });
      router.refresh();
    } catch (err) {
      setMsg({ ok: false, text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="panel">
      <h2>Tus amigos</h2>
      <p className="muted">Agrega jugadores por su usuario para compararte con ellos en la pestaña Amigos.</p>
      <form
        className="inline-form field"
        onSubmit={(e) => {
          e.preventDefault();
          const input = e.currentTarget.elements.namedItem("friend") as HTMLInputElement;
          if (input.value.trim()) void send(input.value.trim(), "POST").then(() => (input.value = ""));
        }}
      >
        <label htmlFor="friend" className="sr-only" style={{ position: "absolute", left: -9999 }}>Usuario</label>
        <input id="friend" name="friend" placeholder="usuario" maxLength={20} autoComplete="off" />
        <button className="btn small" disabled={busy}>Agregar</button>
      </form>
      {msg && <p className={msg.ok ? "muted" : "error"} role="status" style={{ marginTop: "0.5rem" }}>{msg.text}</p>}
      {friends.length === 0 ? (
        <p className="muted" style={{ marginTop: "1rem" }}>Todavía no sigues a nadie.</p>
      ) : (
        <ul className="friend-list">
          {friends.map((f) => (
            <li key={f.username}>
              <span>{f.username}</span>
              <button className="linkish" disabled={busy} onClick={() => void send(f.username, "DELETE")}>Quitar</button>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
