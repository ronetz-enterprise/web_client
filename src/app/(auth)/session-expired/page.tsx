"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { safeAuthDestination, useAuth } from "@/features/authentication";
import { AuthCard } from "@/features/authentication/components/auth-card";
import { routes } from "@/lib/routes";

function SessionExpiredPageInner() {
  const params = useSearchParams();
  const auth = useAuth();
  const router = useRouter();
  const destination = safeAuthDestination(params.get("returnTo"));

  useEffect(() => {
    if (auth.status === "authenticated" || auth.status === "refreshing")
      router.replace(destination);
  }, [auth.status, destination, router]);

  return (
    <AuthCard title="Votre session est terminée">
      <p className="-mt-3 text-[15px] leading-6 text-muted-foreground">
        Reconnectez-vous pour continuer.
      </p>
      <Button
        className="h-11 w-full"
        nativeButton={false}
        render={
          <Link
            href={
              routes.login() + "?returnTo=" + encodeURIComponent(destination)
            }
          />
        }
      >
        Se reconnecter
      </Button>
    </AuthCard>
  );
}

export default function SessionExpiredPage() {
  return (
    <Suspense>
      <SessionExpiredPageInner />
    </Suspense>
  );
}
