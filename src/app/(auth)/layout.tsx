import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/logo";

/** Pages de compte : une page unie, le logo en haut, le formulaire au centre, une rangée de tickets très claire sur les côtés. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col bg-background">
      <span
        aria-hidden
        className="ticket-row absolute inset-x-0 top-1/2 h-[132px] -translate-y-1/2 max-sm:hidden"
      />
      <header className="relative px-5 py-5 sm:px-10 sm:py-7">
        <Link href="/" aria-label="Ronetz, accueil" className="inline-block">
          <Logo />
        </Link>
      </header>
      <main className="relative flex flex-1 justify-center px-5 pt-6 pb-14 sm:items-center sm:pt-2 sm:pb-20">
        {children}
      </main>
      <footer className="relative flex gap-4 px-5 pb-6 text-xs text-muted-foreground sm:px-10">
        <span>© Ronetz</span>
        <Link href="/" className="hover:underline">
          Confidentialité et conditions
        </Link>
      </footer>
    </div>
  );
}
