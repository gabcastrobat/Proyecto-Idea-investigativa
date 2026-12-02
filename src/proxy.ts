/**
 * Proxy (antes "middleware"): primer filtro de rutas protegidas.
 * Solo revisa que exista la cookie de sesión para redirigir rápido al login;
 * la verificación real (sesión válida en la base) se hace en cada página y API.
 */
import { type NextRequest, NextResponse } from "next/server";

const SESSION_COOKIE = "kq_session";

export function proxy(req: NextRequest) {
  if (req.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const url = req.nextUrl.clone();
  url.pathname = "/login";
  url.search = `?next=${encodeURIComponent(req.nextUrl.pathname)}`;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/inicio/:path*", "/arcade/:path*", "/saber/:path*", "/perfil/:path*", "/levels/:path*", "/play/:path*", "/daily/:path*", "/leaderboard/:path*", "/achievements/:path*"],
};
