import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth/session";

export const metadata = { title: "Crear cuenta" };

export default async function Page() {
  if (await getCurrentUser().catch(() => null)) redirect("/inicio");
  return (
    <div className="wrap">
      <Suspense>
        <AuthForm mode="register" />
      </Suspense>
    </div>
  );
}
