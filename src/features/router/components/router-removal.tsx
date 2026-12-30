"use client";

import { RecordSection } from "@/components/patterns/record-page";
import type { Router } from "../model/router";
import { ROUTER_REMOVAL_COMMANDS } from "../model/router-removal";
import { CopyLine } from "./router-setup";

/** Routeur révoqué : commandes pour que le portail du gérant fonctionne à nouveau sans Ronetz. */
export function RouterRemovalSection({ router }: { router: Router }) {
  if (router.lifecycleStatus !== "REVOKED") return null;
  return (
    <RecordSection title="Retirer Ronetz de ce routeur">
      <div className="space-y-3 text-sm">
        <p>
          Ce routeur n&apos;est plus relié à Ronetz. Pour que votre portail
          Wi-Fi fonctionne à nouveau sans Ronetz, collez ces commandes dans le
          terminal du routeur (WinBox &gt; New Terminal).
        </p>
        <CopyLine
          value={ROUTER_REMOVAL_COMMANDS}
          label="Copier les commandes"
          doneLabel="Commandes copiées"
          multiline
        />
        <p className="text-muted-foreground">
          Retire la liaison avec Ronetz et remet votre ancienne page de
          connexion Wi-Fi ; vos autres réglages ne sont pas modifiés.
        </p>
      </div>
    </RecordSection>
  );
}
