"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const I = {
  home: <path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  flask: <path d="M9 3h6M10 3v6L4.5 18.5A1.6 1.6 0 0 0 5.9 21h12.2a1.6 1.6 0 0 0 1.4-2.5L14 9V3M7 15h10" />,
  play: <path d="M7 4.5v15l12.5-7.5z" />,
  trophy: <path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5a3 3 0 0 0 3.5 4M16 6h3.5a3 3 0 0 1-3.5 4M12 13v4M8 21h8M9.5 17h5" />,
  user: <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0" />,
};

const Icon = ({ d }: { d: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
);

const TABS = [
  { href: "/inicio", label: "Inicio", icon: I.home, match: ["/inicio"] },
  { href: "/saber", label: "Saber 11", icon: I.flask, match: ["/saber"] },
  { href: "/arcade", label: "Jugar", icon: I.play, match: ["/arcade", "/levels", "/play", "/daily"], center: true },
  { href: "/leaderboard", label: "Ranking", icon: I.trophy, match: ["/leaderboard"] },
  { href: "/perfil", label: "Perfil", icon: I.user, match: ["/perfil", "/achievements"] },
];

const isActive = (path: string, match: string[]) => match.some((m) => path === m || path.startsWith(m + "/"));

export function TabBar() {
  const path = usePathname();
  return (
    <nav className="tabbar" aria-label="Principal">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} className={t.center ? "play-tab" : undefined} aria-current={isActive(path, t.match) ? "page" : undefined}>
          {t.center ? <span className="bubble"><Icon d={t.icon} /></span> : <Icon d={t.icon} />}
          <span>{t.label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function TopLinks() {
  const path = usePathname();
  return (
    <nav className="top-links" aria-label="Principal">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={isActive(path, t.match) ? "page" : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}
