import { redirect } from "next/navigation";
import { Pulso } from "@/components/arcade/Pulso";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata = { title: "Pulso Neón" };

export default async function Page() {
  if (!(await getCurrentUser())) redirect("/login?next=/arcade/pulso");
  return <Pulso />;
}
