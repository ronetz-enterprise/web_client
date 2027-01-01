import type { LedgerTransaction, Withdrawal } from "./finance";

/**
 * Journal du gérant : une ligne par événement (vente, retrait, remboursement), pas une ligne par
 * écriture. Le grand livre garde ses écritures (réservation, libération, règlement) ; ici, un
 * retrait n'occupe qu'une ligne, dont l'état change du début à la fin.
 */
export type JournalFilter = "all" | "sales" | "withdrawals";

export type JournalState = {
  label: string;
  tone: "success" | "warning" | "danger" | "neutral";
};

export type JournalLine = {
  id: string;
  title: string;
  /** Instant affiché (ISO). */
  at: string;
  /** Montant, toujours positif : le sens est donné par `flow`. */
  amount: number;
  /** `in` : gagné (+) ; `out` : parti (−) ; `void` : rien n'a bougé au final (barré) ; `none` : sans sens. */
  flow: "in" | "out" | "void" | "none";
  /** Vente : ce que le client a payé et la commission Ronetz. */
  sale?: { paid: number; commission: number };
  state?: JournalState;
  /** Retrait que le gérant peut encore annuler. */
  cancellable?: Withdrawal;
};

const operators: Record<string, string> = {
  MTN: "MTN",
  ORANGEMONEY: "Orange",
};

const RETURNED = "argent rendu sur votre solde";

const withdrawalStates: Record<string, JournalState & { returned?: boolean }> =
  {
    PENDING_APPROVAL: {
      label: "En attente d’accord, réponse sous 2 jours",
      tone: "warning",
    },
    PROCESSING: { label: "En cours", tone: "warning" },
    COMPLETED: { label: "Envoyé", tone: "success" },
    FAILED: { label: `Échoué, ${RETURNED}`, tone: "danger", returned: true },
    REJECTED: { label: `Refusé, ${RETURNED}`, tone: "danger", returned: true },
    CANCELLED: {
      label: `Annulé, ${RETURNED}`,
      tone: "neutral",
      returned: true,
    },
    REVERSED: {
      label: `Annulé par l’opérateur, ${RETURNED}`,
      tone: "danger",
      returned: true,
    },
  };

export function withdrawalLine(w: Withdrawal, at?: string): JournalLine {
  const known = withdrawalStates[w.status];
  const open = w.status === "PENDING_APPROVAL" || w.status === "PROCESSING";
  const reason =
    w.status === "REJECTED" && w.decisionReason ? ` (${w.decisionReason})` : "";
  return {
    id: w.id,
    title: `Retrait vers ${operators[w.network] ?? w.network}`,
    at:
      at ??
      (open ? w.requestedAt : (w.completedAt ?? w.decidedAt ?? w.requestedAt)),
    amount: w.amount,
    flow: known?.returned ? "void" : "out",
    state: {
      label: (known?.label ?? "En cours") + reason,
      tone: known?.tone ?? "warning",
    },
    cancellable: w.status === "PENDING_APPROVAL" ? w : undefined,
  };
}

const WITHDRAWAL_REFERENCE =
  /^(?:WITHDRAWAL|WITHDRAWAL_RELEASE|PAYOUT|PAYOUT_REVERSAL):([0-9a-f-]{36})$/i;

/** Retrait auquel se rattache une écriture, d'après sa référence (`PAYOUT:<id du retrait>`). */
export function withdrawalIdOf(tx: LedgerTransaction): string | null {
  return WITHDRAWAL_REFERENCE.exec(tx.reference)?.[1]?.toLowerCase() ?? null;
}

/**
 * Écriture qui porte la ligne du retrait : la dernière de son histoire. Les autres sont masquées,
 * donc un retrait n'apparaît qu'une fois, même si ses écritures tombent sur deux pages.
 */
function carryingType(status: string) {
  if (status === "COMPLETED") return "PAYOUT";
  if (status === "REVERSED") return "PAYOUT_REVERSAL";
  if (["FAILED", "REJECTED", "CANCELLED"].includes(status))
    return "WITHDRAWAL_RELEASE";
  return "WITHDRAWAL";
}

const otherTypes: Record<
  string,
  { title: string; flow: JournalLine["flow"]; state?: JournalState }
> = {
  REFUND: { title: "Remboursement client", flow: "out" },
  REFUND_REVERSAL: {
    title: "Remboursement client refusé",
    flow: "in",
    state: { label: "Argent rendu sur votre solde", tone: "neutral" },
  },
  MANUAL_PAYOUT: {
    title: "Retrait",
    flow: "out",
    state: { label: "Envoyé", tone: "success" },
  },
  MANUAL_PAYOUT_REVERSAL: {
    title: "Retrait annulé",
    flow: "in",
    state: { label: "Argent rendu sur votre solde", tone: "neutral" },
  },
  ADJUSTMENT: { title: "Ajustement", flow: "none" },
};

/** Écritures internes, sans effet sur ce que le gérant peut retirer. */
const hiddenTypes = new Set(["COMMISSION", "REFUND_SETTLEMENT"]);

/** Transforme une page du grand livre en lignes du journal. */
export function journalLines(
  transactions: LedgerTransaction[],
  withdrawals: ReadonlyMap<string, Withdrawal>,
): JournalLine[] {
  return transactions.flatMap((tx): JournalLine[] => {
    if (hiddenTypes.has(tx.type)) return [];
    if (tx.type === "SALE")
      return [
        {
          id: tx.id,
          title: "Vente",
          at: tx.createdAt,
          amount: tx.netAmount,
          flow: "in",
          sale: { paid: tx.grossAmount, commission: tx.commissionAmount },
        },
      ];
    const withdrawalId = withdrawalIdOf(tx);
    const withdrawal = withdrawalId ? withdrawals.get(withdrawalId) : undefined;
    if (withdrawal)
      return carryingType(withdrawal.status) === tx.type
        ? [withdrawalLine(withdrawal, tx.createdAt)]
        : [];
    const other = otherTypes[tx.type];
    return [
      {
        id: tx.id,
        title: other?.title ?? "Mouvement",
        at: tx.createdAt,
        amount: tx.netAmount,
        flow: other?.flow ?? "none",
        state: other?.state,
      },
    ];
  });
}
