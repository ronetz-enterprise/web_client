"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { SessionRecovery } from "@/features/authentication/components/session-recovery";
import { useAuth } from "@/features/authentication/hooks/auth-provider";
import { isAccessible, useMemberships } from "@/features/memberships";
import { Skeleton } from "@/components/ui/skeleton";
import { routes } from "@/lib/routes";
import { usePrincipal } from "@/features/identity";
import { OrganizationAccessNotice } from "./access-notice";
import {
  getStoredOrganizationId,
  OrganizationProvider,
} from "../hooks/organization-context";

function Loading() {
  return (
    <div
      role="status"
      aria-label="Chargement"
      className="flex min-h-svh flex-col gap-4 p-8"
    >
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-40 w-full max-w-3xl" />
    </div>
  );
}

/**
 * Garde de la console : session ouverte, puis organisation active.
 * - pas de session → connexion, avec retour à la page demandée ;
 * - aucune organisation → onboarding ;
 * - une organisation accessible → console ;
 * - plusieurs (anciens comptes) → celle déjà choisie, sinon écran de choix.
 */
export function ConsoleGate({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const signedOut = auth.status === "anonymous" || auth.status === "expired";
  // Adresse non confirmée : l'API refuse tout le reste, on mène à l'écran de confirmation.
  const principal = usePrincipal();
  const unverified = principal.data?.emailVerified === false;
  // L'administrateur plateforme n'a pas d'organisation : il n'entre jamais dans l'espace gérant.
  const platformAdmin = principal.data?.platformAdmin === true;
  useEffect(() => {
    if (platformAdmin) router.replace(routes.admin());
    else if (unverified) router.replace(routes.verifyEmail());
  }, [platformAdmin, unverified, router]);
  const memberships = useMemberships(!platformAdmin);

  useEffect(() => {
    if (signedOut) {
      router.replace(
        routes.login() + "?returnTo=" + encodeURIComponent(pathname),
      );
    }
  }, [signedOut, pathname, router]);

  const items = memberships.data;
  const accessible = items?.filter(isAccessible) ?? [];
  const stored =
    typeof window === "undefined" ? null : getStoredOrganizationId();
  const chosen =
    accessible.length === 1
      ? accessible[0]
      : accessible.find((m) => m.organizationId === stored);
  // Mon compte reste joignable sans organisation (l'avis d'accès y renvoie).
  const accountPage = pathname === routes.account();
  // Ne jamais décider sur une liste en cache en cours de rafraîchissement : juste après la
  // création de l'organisation, le cache contient encore la liste vide de la première visite,
  // ce qui renvoyait à l'onboarding en boucle (il fallait se reconnecter pour vider le cache).
  const fresh = !memberships.isFetching;
  const needsOnboarding =
    fresh && !accountPage && items !== undefined && items.length === 0;
  const needsChoice =
    fresh && !accountPage && accessible.length > 1 && !chosen;

  useEffect(() => {
    if (needsOnboarding) router.replace(routes.onboardingOrg());
    else if (needsChoice) router.replace(routes.selectOrg());
  }, [needsOnboarding, needsChoice, router]);

  if (auth.status === "unavailable") return <SessionRecovery />;
  if (auth.status === "initializing" || signedOut || unverified || platformAdmin)
    return <Loading />;
  if (accountPage && !chosen && (memberships.isError || items))
    return <>{children}</>;
  if (memberships.isError)
    return (
      <div className="p-6">
        <OrganizationAccessNotice
          error={memberships.error}
          retry={() => void memberships.refetch()}
        />
      </div>
    );
  if (!items || needsOnboarding || needsChoice || (!fresh && !chosen))
    return <Loading />;
  if (!chosen)
    return (
      <div className="p-6">
        <OrganizationAccessNotice />
      </div>
    );
  return (
    <OrganizationProvider membership={chosen}>{children}</OrganizationProvider>
  );
}
