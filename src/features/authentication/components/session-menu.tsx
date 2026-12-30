"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Logout01Icon,
  Settings01Icon,
  UnfoldMoreIcon,
  UserCircleIcon,
} from "@hugeicons/core-free-icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { routes } from "@/lib/routes";
import { usePrincipal } from "@/features/identity";
import { useAuth } from "../hooks/auth-provider";

/** Pied de barre latérale : compte connecté, avec Mon compte, Réglages et déconnexion. */
export function SessionMenu() {
  const auth = useAuth();
  const principal = usePrincipal();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useSidebar();
  const [busy, setBusy] = useState(false);

  const p = principal.data;
  const email = p?.email ?? auth.loginEmail ?? "";
  const name = p ? `${p.firstName} ${p.lastName}` : email.split("@")[0];
  const initials = p
    ? `${p.firstName[0] ?? ""}${p.lastName[0] ?? ""}`.toUpperCase()
    : name.slice(0, 2).toUpperCase();

  function go(href: string) {
    setOpenMobile(false);
    router.push(href);
  }

  function logout() {
    if (busy) return;
    setBusy(true);
    void auth
      .logout()
      .then((result) =>
        router.replace(routes.login() + "?logout=" + result.server),
      );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            size="lg"
            aria-label={`${name} — compte utilisateur`}
          />
        }
      >
        <span
          aria-hidden
          className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium"
        >
          {initials}
        </span>
        <span className="grid min-w-0 flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate font-medium">{name}</span>
          <span className="truncate text-xs text-muted-foreground">
            {email}
          </span>
        </span>
        <HugeiconsIcon
          icon={UnfoldMoreIcon}
          strokeWidth={1.75}
          aria-hidden
          className="ml-auto size-4 shrink-0 opacity-60 group-data-[collapsible=icon]:hidden"
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-60"
        side={isMobile ? "top" : "right"}
        align="end"
        sideOffset={8}
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate font-normal text-muted-foreground">
            {email}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => go(routes.account())}>
            <HugeiconsIcon
              icon={UserCircleIcon}
              strokeWidth={1.75}
              aria-hidden
            />
            Mon compte
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => go(routes.settingsGeneral())}>
            <HugeiconsIcon
              icon={Settings01Icon}
              strokeWidth={1.75}
              aria-hidden
            />
            Réglages
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={busy} onClick={logout}>
          <HugeiconsIcon icon={Logout01Icon} strokeWidth={1.75} aria-hidden />
          Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
