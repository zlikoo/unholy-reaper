import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/layout/logo";
import { SceneBackground } from "@/components/layout/scene-background";
import { SiteFooter } from "@/components/layout/site-footer";
import { Card, CardBody } from "@/components/ui/card";
import { LoginForm } from "@/features/auth/components/login-form";
import { getCurrentUser } from "@/features/auth/session";
import { setupAvailable } from "@/features/setup/status";

export const metadata: Metadata = { title: "Login" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/");
  // Leere Datenbank: zuerst die Ersteinrichtung
  if (await setupAvailable()) redirect("/setup");

  return (
    <main className="flex min-h-screen flex-col">
      <SceneBackground variant="full" />
      <div className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 text-center">
            <h1 className="sr-only">Unholy Reaper MC · Login</h1>
            <Logo className="mx-auto w-64 drop-shadow-[0_0_30px_rgb(181_18_27/0.3)] sm:w-72" />
          </div>
          <Card>
            <CardBody className="p-5 sm:p-6">
              <LoginForm />
            </CardBody>
          </Card>
          <p className="mt-6 text-center text-xs text-ash/70">Nur für Mitglieder.</p>
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}
