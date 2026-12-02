import "@fontsource/young-serif/400.css";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Header } from "@/components/Header";

export const metadata: Metadata = {
  title: "Paso de Huarong — Klotski",
  description: "Desliza los bloques y saca la pieza dorada por la ranura. Niveles, estrellas, logros y desafío diario.",
};

export const viewport: Viewport = { themeColor: "#1e4a43", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <Header />
        <main>{children}</main>
      </body>
    </html>
  );
}
