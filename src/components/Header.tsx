import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { gameDate, visibleStreak } from "@/lib/game/daily";
import { LogoutButton } from "./LogoutButton";
import { NavLinks } from "./NavLinks";

export function Logo() {
  return (
    <span className="logo-mark" aria-hidden>
      <span /><span /><span />
    </span>
  );
}

export async function Header() {
  const user = await getCurrentUser().catch(() => null);
  return (
    <header className="topbar">
      <div className="wrap">
        <Link href={user ? "/levels" : "/"} className="logo">
          <Logo /> Paso de Huarong
        </Link>
        {user ? (
          <>
            <NavLinks />
            <div className="status">
              <span className="chip" title="Pistas disponibles">💡 {user.hintTokens}</span>
              <span className="chip" title="Racha del desafío diario">🔥 {visibleStreak(user.lastDailyDate, user.currentStreak, gameDate())}</span>
              <span className="muted">{user.username}</span>
              <LogoutButton />
            </div>
          </>
        ) : (
          <div className="status">
            <Link href="/login" className="btn ghost small">Iniciar sesión</Link>
          </div>
        )}
      </div>
    </header>
  );
}
