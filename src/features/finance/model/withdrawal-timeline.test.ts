import { describe, expect, it } from "vitest";

import { withdrawalDecideBy } from "@/features/platform-admin/model/platform";
import { withdrawalTimeline, type Withdrawal } from "./finance";

const pending: Withdrawal = {
  id: "00000000-0000-4000-8000-000000000001",
  organizationId: "00000000-0000-4000-8000-000000000002",
  amount: 150_000,
  currency: "XAF",
  network: "MTN",
  country: "CM",
  maskedMsisdn: "2376****7766",
  recipientName: "Serge Mbarga",
  status: "PENDING_APPROVAL",
  requestedAt: "2026-11-29T08:00:00Z",
  decidedAt: null,
  decisionReason: null,
  completedAt: null,
  failureReason: null,
} as Withdrawal;

describe("retrait au-dessus du seuil (décision du 2026-11-29)", () => {
  it("annonce au gérant une décision sous 2 jours, montant réservé", () => {
    const step = withdrawalTimeline(pending).find((s) => s.id === "approved");
    expect(step?.title).toBe("En attente d’accord");
    expect(step?.description).toContain("sous 2 jours");
    expect(step?.description).toContain("réservé");
  });

  it("n'affiche plus le délai une fois le retrait accepté", () => {
    const step = withdrawalTimeline({
      ...pending,
      status: "PROCESSING",
      decidedAt: "2026-11-30T09:00:00Z",
    }).find((s) => s.id === "approved");
    expect(step?.title).toBe("Accepté");
    expect(step?.description).toBeUndefined();
  });

  it("fixe la date limite de l'administrateur à la demande plus 2 jours", () => {
    expect(withdrawalDecideBy("2026-11-29T08:00:00Z")).toBe(
      "2026-12-01T08:00:00.000Z",
    );
  });
});
