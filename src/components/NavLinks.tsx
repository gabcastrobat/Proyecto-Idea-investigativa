"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/levels", label: "Niveles" },
  { href: "/daily", label: "Desafío diario" },
  { href: "/leaderboard", label: "Clasificación" },
  { href: "/achievements", label: "Logros" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav className="nav" aria-label="Principal">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} aria-current={path.startsWith(l.href) ? "page" : undefined}>
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
