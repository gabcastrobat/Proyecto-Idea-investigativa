import { redirect } from "next/navigation";
import { Tubos } from "@/components/arcade/Tubos";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata = { title: "Tubos de Ensayo" };

export default async function Page() {
  if (!(await getCurrentUser())) redirect("/login?next=/arcade/tubos");
  return <Tubos />;
}
