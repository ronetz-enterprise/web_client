import { describe, expect, it } from "vitest";

import type { LedgerTransaction, Withdrawal } from "./finance";
import { journalLines, withdrawalLine } from "./journal";

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const MTN = uuid(1);
const ORANGE = uuid(2);

let next = 100;
function tx(
  type: string,
  reference: string,
  net: number,
  hour: string,
  commission = 0,
): LedgerTransaction {
  return {
    id: uuid(next++),
    reference,
    type,
    grossAmount: net + commission,
    commissionAmount: commission,
    netAmount: net,
    currency: "XAF",
    createdAt: `2027-01-01T${hour}:00Z`,
  };
}
function withdrawal(
  id: string,
  network: string,
  status: string,
  extra: Partial<Withdrawal> = {},
): Withdrawal {
  return {
    id,
    organizationId: uuid(9),
    amount: 1300,
    currency: "XAF",
    network,
    country: "CM",
    maskedMsisdn: "2376****7766",
    recipientName: "Serge Mbarga",
    status,
    requestedAt: "2027-01-01T14:44:00Z",
    decidedAt: null,
    decisionReason: null,
    completedAt: null,
    failureReason: null,
    ...extra,
  };
}
const byId = (...list: Withdrawal[]) => new Map(list.map((w) => [w.id, w]));

// Le grand livre du 2027-01-01, tel que le gérant le voyait en six lignes.
const firstDay = [
  tx("PAYOUT", `PAYOUT:${MTN}`, 1300, "15:05"),
  tx("WITHDRAWAL", `WITHDRAWAL:${MTN}`, 1300, "15:04"),
  tx("WITHDRAWAL_RELEASE", `WITHDRAWAL_RELEASE:${ORANGE}`, 1300, "15:00"),
  tx("WITHDRAWAL", `WITHDRAWAL:${ORANGE}`, 1300, "14:44"),
  tx("SALE", `SALE:${uuid(50)}`, 450, "14:33", 50),
  tx("SALE", `SALE:${uuid(51)}`, 900, "14:20", 100),
];

describe("journal du gérant", () => {
  it("montre une seule ligne par retrait, et les montants redonnent le solde", () => {
    const lines = journalLines(
      firstDay,
      byId(
        withdrawal(MTN, "MTN", "COMPLETED"),
        withdrawal(ORANGE, "ORANGEMONEY", "FAILED"),
      ),
    );
    expect(
      lines.map((l) => [l.title, l.at.slice(11, 16), l.flow, l.amount]),
    ).toEqual([
      ["Retrait vers MTN", "15:05", "out", 1300],
      ["Retrait vers Orange", "15:00", "void", 1300],
      ["Vente", "14:33", "in", 450],
      ["Vente", "14:20", "in", 900],
    ]);
    expect(lines[0].state?.label).toBe("Envoyé");
    expect(lines[1].state?.label).toBe("Échoué, argent rendu sur votre solde");
    expect(lines[2].sale).toEqual({ paid: 500, commission: 50 });
    const total = lines.reduce(
      (sum, l) =>
        sum + (l.flow === "in" ? l.amount : l.flow === "out" ? -l.amount : 0),
      0,
    );
    expect(total).toBe(50);
  });

  it("garde une ligne « En cours » tant que le retrait n'est pas terminé", () => {
    const lines = journalLines(
      [tx("WITHDRAWAL", `WITHDRAWAL:${MTN}`, 1300, "15:04")],
      byId(withdrawal(MTN, "MTN", "PROCESSING")),
    );
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({
      flow: "out",
      state: { label: "En cours" },
    });
  });

  it("n'affiche pas deux fois un retrait dont les écritures sont sur deux pages", () => {
    const known = byId(
      withdrawal(MTN, "MTN", "COMPLETED"),
      withdrawal(ORANGE, "ORANGEMONEY", "FAILED"),
    );
    const pages = [firstDay.slice(0, 1), firstDay.slice(1)];
    const all = pages.flatMap((p) => journalLines(p, known));
    expect(all.filter((l) => l.id === MTN)).toHaveLength(1);
  });

  it.each(["FAILED", "REJECTED", "CANCELLED", "REVERSED"])(
    "%s : l'argent est rendu, le montant est barré",
    (status) => {
      const line = withdrawalLine(withdrawal(MTN, "MTN", status));
      expect(line.flow).toBe("void");
      expect(line.state?.label).toContain("argent rendu sur votre solde");
    },
  );

  it("n'affiche une ligne que pour l'annulation d'un versement déjà réglé", () => {
    const lines = journalLines(
      [
        tx("PAYOUT_REVERSAL", `PAYOUT_REVERSAL:${MTN}`, 1300, "16:00"),
        ...firstDay.slice(0, 2),
      ],
      byId(withdrawal(MTN, "MTN", "REVERSED")),
    );
    expect(lines).toHaveLength(1);
    expect(lines[0].flow).toBe("void");
  });

  it("ne laisse annuler que les retraits en attente d'accord", () => {
    expect(
      withdrawalLine(withdrawal(MTN, "MTN", "PENDING_APPROVAL")).cancellable,
    ).toBeDefined();
    expect(
      withdrawalLine(withdrawal(MTN, "MTN", "PROCESSING")).cancellable,
    ).toBeUndefined();
  });

  it("montre un remboursement client en moins et masque son règlement interne", () => {
    const lines = journalLines(
      [
        tx("REFUND_SETTLEMENT", `REFUND_SETTLEMENT:${uuid(60)}`, 500, "15:10"),
        tx("REFUND", `REFUND:${uuid(60)}`, 450, "15:09", 50),
      ],
      new Map(),
    );
    expect(lines.map((l) => [l.title, l.flow, l.amount])).toEqual([
      ["Remboursement client", "out", 450],
    ]);
  });
});
