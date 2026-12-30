import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Router } from "../model/router";
import { ROUTER_REMOVAL_COMMANDS } from "../model/router-removal";
import { RouterRemovalSection } from "./router-removal";

const EXPECTED =
  ':put "Ronetz: retrait en cours..."\n' +
  '/system scheduler remove [find where name="ronetz-heartbeat"]\n' +
  '/ip firewall filter remove [find where comment="ronetz-coa"]\n' +
  '/radius remove [find where comment="ronetz-radius"]\n' +
  '/ip route remove [find where comment="ronetz-radius"]\n' +
  '/ip hotspot walled-garden remove [find where !dynamic and comment~"^ronetz"]\n' +
  '/ip hotspot walled-garden ip remove [find where !dynamic and comment~"^ronetz"]\n' +
  ':foreach f in=[/file find where name~"login-avant-ronetz.html"] do={ :local old [/file get $f name]; :local page ([:pick $old 0 [:find $old "login-avant-ronetz"]] . "login.html"); /file remove [find where name=$page]; /file set $f name=$page }\n' +
  ':if ([:len [/interface wireguard find where name="wg0"]] > 0) do={ /interface wireguard peers remove [find where interface=wg0]; /ip address remove [find where interface=wg0]; /interface wireguard remove [find where name="wg0"] }\n' +
  ':if ([:len [/radius find where service~"hotspot"]] = 0) do={ /ip hotspot profile set [find where use-radius=yes] use-radius=no; /radius incoming set accept=no }\n' +
  ':put "Ronetz: retire de ce routeur. Votre portail Wi-Fi n\'utilise plus Ronetz : creez vos propres comptes (IP > Hotspot > Users) ou desactivez le portail (IP > Hotspot)."\n';

const base: Router = {
  id: "3f6c1f5e-0f3a-4a1e-9c0f-2b7d1e4a9c10",
  organizationId: "3f6c1f5e-0f3a-4a1e-9c0f-2b7d1e4a9c11",
  siteId: null,
  name: "Routeur",
  vendor: "MikroTik",
  model: "hAP ax²",
  lifecycleStatus: "ACTIVE",
  provisioningStatus: "REGISTERED",
  connectivityStatus: "ONLINE",
  provisioningOperationId: "op-1",
  configurationArtifactId: "a-1",
  failureCode: null,
  pendingAction: null,
  lastSeenAt: null,
  createdAt: "2026-09-01T10:00:00+00:00",
  updatedAt: "2026-09-01T10:00:00+00:00",
};

afterEach(cleanup);

describe("ROUTER_REMOVAL_COMMANDS", () => {
  it("reste identique au bloc testé sur routeur, au caractère près", () => {
    expect(ROUTER_REMOVAL_COMMANDS).toBe(EXPECTED);
    expect(ROUTER_REMOVAL_COMMANDS.split("\n")).toHaveLength(12);
  });
});

describe("RouterRemovalSection", () => {
  it("apparaît pour un routeur révoqué", () => {
    render(
      <RouterRemovalSection router={{ ...base, lifecycleStatus: "REVOKED" }} />,
    );
    expect(screen.getByText("Retirer Ronetz de ce routeur")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Copier les commandes" }),
    ).toBeTruthy();
  });

  it.each(["ACTIVE", "SUSPENDED"] as const)("n'apparaît pas si %s", (s) => {
    const { container } = render(
      <RouterRemovalSection router={{ ...base, lifecycleStatus: s }} />,
    );
    expect(container.innerHTML).toBe("");
  });
});
