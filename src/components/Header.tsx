import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/session";
import { APP_NAME } from "@/lib/brand";
import { gameDate, visibleStreak } from "@/lib/game/daily";
import { levelFromXp } from "@/lib/progress";
import { Logo } from "./Logo";
import { TabBar, TopLinks } from "./NavLinks";

export { Logo };

export async function Header() {
  const user = await getCurrentUser().catch(() => null);
  const streak = user ? visibleStreak(user.lastDailyDate, user.currentStreak, gameDate()) : 0;
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <Link href={user ? "/inicio" : "/"} className="logo">
            <Logo /> {APP_NAME}
          </Link>
          {user && <TopLinks />}
          {user ? (
            <div className="status">
              <Link href="/perfil" className="pill lvl" title="Tu nivel de experiencia">Nv {levelFromXp(user.xp).level}</Link>
              <span className="pill" title="Esporas: se ganan jugando y se canjean por pistas"><span className="ico" aria-hidden>🍄</span>{user.coins}<span className="sr-only"> esporas</span></span>
              <span className="pill" title="Racha del desafío diario"><span className="ico" aria-hidden>🔥</span>{streak}<span className="sr-only"> días de racha</span></span>
            </div>
          ) : (
            <div className="status">
              <Link href="/login" className="btn ghost small">Entrar</Link>
            </div>
          )}
        </div>
      </header>
      {user && <TabBar />}
    </>
  );
}
