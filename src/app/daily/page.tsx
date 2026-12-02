import { redirect } from "next/navigation";
import { Game } from "@/components/Game";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata = { title: "Desafío diario" };

export default async function DailyPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/daily");
  return <Game mode={{ daily: true }} />;
}
