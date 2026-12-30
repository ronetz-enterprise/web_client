import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Router } from "../model/router";
import { StaleRouterNotice } from "./router-stale";

const ORG = "3f6c1f5e-0f3a-4a1e-9c0f-2b7d1e4a9c11";
let role = "OWNER";

vi.mock("@/features/authentication/hooks/auth-provider", () => ({
  useAuth: () => ({ request: vi.fn().mockResolvedValue({}) }),
}));
vi.mock("@/features/organizations/hooks/organization-context", () => ({
  useOrganization: () => ({
    organizationId: ORG,
    orgApi: (p = "") => `/api/organizations/x${p}`,
    membership: {
      organizationId: ORG,
      role,
      membershipStatus: "ACTIVE",
      organizationStatus: "ACTIVE",
    },
  }),
}));

const hoursAgo = (h: number) =>
  new Date(Date.now() - h * 3600 * 1000).toISOString();

const base: Router = {
  id: "3f6c1f5e-0f3a-4a1e-9c0f-2b7d1e4a9c10",
  organizationId: ORG,
  siteId: null,
  name: "Routeur bar",
  vendor: "MikroTik",
  model: "hAP ax²",
  lifecycleStatus: "ACTIVE",
  provisioningStatus: "REGISTERED",
  connectivityStatus: "OFFLINE",
  provisioningOperationId: "op-1",
  configurationArtifactId: "a-1",
  failureCode: null,
  pendingAction: null,
  lastSeenAt: hoursAgo(30),
  createdAt: "2026-09-01T10:00:00+00:00",
  updatedAt: "2026-09-01T10:00:00+00:00",
};

function show(router: Router) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <StaleRouterNotice router={router} site={null} />
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  role = "OWNER";
});

describe("StaleRouterNotice", () => {
  it("propose le retrait d'un routeur hors ligne depuis plus de 24 h", () => {
    show(base);
    expect(
      screen.getByText(/ne donne plus de nouvelles depuis le/),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retirer ce routeur" }));
    expect(screen.getByText("Retirer le routeur ?")).toBeTruthy();
  });

  it.each<[string, Partial<Router>]>([
    ["hors ligne depuis moins de 24 h", { lastSeenAt: hoursAgo(5) }],
    ["état inconnu", { connectivityStatus: "UNKNOWN" }],
    ["suspendu", { lifecycleStatus: "SUSPENDED" }],
    ["action en cours", { pendingAction: "SUSPEND" } as Partial<Router>],
    ["révoqué", { lifecycleStatus: "REVOKED" }],
    [
      "jamais installé",
      { provisioningStatus: "PENDING_ENROLLMENT", lastSeenAt: null },
    ],
    ["en ligne", { connectivityStatus: "ONLINE" }],
  ])("absent si %s", (_, patch) => {
    const { container } = show({ ...base, ...patch });
    expect(container.innerHTML).toBe("");
  });

  it("absent pour un membre qui n'est pas propriétaire", () => {
    role = "MEMBER";
    const { container } = show(base);
    expect(container.innerHTML).toBe("");
  });
});
