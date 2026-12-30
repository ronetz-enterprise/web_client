"use client";

import { useState } from "react";
import { toast } from "sonner";
import { RecordNotice } from "@/components/patterns/record-page";
import { Button } from "@/components/ui/button";
import { useOrganization } from "@/features/organizations/hooks/organization-context";
import type { Site } from "@/features/site/model/site";
import { formatDateTime } from "@/lib/format";
import {
  routerCapabilities,
  suggestStaleRemoval,
  type Router,
} from "../model/router";
import { useRouterCommands } from "./router-commands";
import { ROUTER_ACTIONS, RouterActionDialog } from "./router-settings";

/** Routeur muet depuis plus de 24 h : proposer de le retirer (révocation existante). */
export function StaleRouterNotice({
  router,
  site,
}: {
  router: Router;
  site: Pick<Site, "id" | "organizationId" | "status"> | null;
}) {
  const { membership } = useOrganization();
  const caps = routerCapabilities(membership, router, site);
  if (!suggestStaleRemoval(router, caps.revoke)) return null;
  return <StaleRouterRemoval router={router} />;
}

function StaleRouterRemoval({ router }: { router: Router }) {
  const [open, setOpen] = useState(false);
  const commands = useRouterCommands(router);
  async function confirm() {
    if (await commands.send("revoke")) {
      toast.success(ROUTER_ACTIONS.revoke.done);
      setOpen(false);
    }
  }
  return (
    <>
      <RecordNotice
        action={
          <Button
            variant="outline"
            className="h-11 md:h-9"
            disabled={commands.pending}
            onClick={() => {
              commands.reset();
              setOpen(true);
            }}
          >
            Retirer ce routeur
          </Button>
        }
      >
        Ce routeur ne donne plus de nouvelles depuis le{" "}
        {formatDateTime(router.lastSeenAt)}. Si vous l&apos;avez remplacé ou
        réinstallé sous un autre nom, retirez-le : il ne sera plus compté et ne
        pourra plus vendre.
      </RecordNotice>
      <RouterActionDialog
        router={router}
        selection={open ? "revoke" : null}
        commands={commands}
        onClose={() => setOpen(false)}
        onConfirm={() => void confirm()}
      />
    </>
  );
}
