import { notFound, redirect } from "next/navigation";
import { Game } from "@/components/Game";
import { getCurrentUser } from "@/lib/auth/session";
import { LEVELS } from "@/lib/game/levels";

export const metadata = { title: "Paso de Huarong" };

export default async function PlayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const levelId = Number(id);
  if (!Number.isInteger(levelId) || !LEVELS.some((l) => l.id === levelId)) notFound();
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/play/${levelId}`);
  // El desbloqueo se valida en el servidor al abrir el intento (/api/attempts).
  return <Game mode={{ levelId }} />;
}
