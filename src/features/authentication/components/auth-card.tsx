import type { ReactNode } from "react";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { cn } from "@/lib/utils";

/**
 * La carte d'une page de compte, bordée d'un trait fin (sans cadre sur téléphone) : titre, formulaire, puis une ligne de pied
 * (« Nouveau sur Ronetz ? Créer un compte »). Champs et boutons font tous 44 px de haut.
 */
export function AuthCard({
  title,
  children,
  footer,
}: {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="flex w-full max-w-[448px] flex-col gap-6 sm:rounded-xl sm:border sm:border-border sm:bg-card sm:p-8 [&_[data-slot=button]]:text-[15px] [&_[data-slot=input-group]]:h-11 [&_[data-slot=input]]:h-11 [&_input]:text-base">
      <h1 className="text-[28px] leading-[1.15] font-semibold tracking-tight">
        {title}
      </h1>
      {children}
      {footer ? (
        <div className="border-t border-border pt-5 text-sm text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </div>
  );
}

/** La pastille qui dit d'un coup d'œil où l'on en est : e-mail parti, adresse confirmée, lien expiré. */
export function AuthMark({
  icon,
  tone = "ok",
}: {
  icon: IconSvgElement;
  tone?: "ok" | "warn";
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-12 place-items-center rounded-full",
        tone === "ok"
          ? "bg-success text-success-foreground"
          : "bg-warning text-warning-foreground",
      )}
    >
      <HugeiconsIcon icon={icon} strokeWidth={1.8} className="size-6" />
    </span>
  );
}
