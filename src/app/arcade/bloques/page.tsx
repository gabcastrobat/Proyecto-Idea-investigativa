import { redirect } from "next/navigation";
import { Bloques } from "@/components/arcade/Bloques";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata = { title: "Bloques Musgo" };

export default async function Page() {
  if (!(await getCurrentUser())) redirect("/login?next=/arcade/bloques");
  return <Bloques />;
}
