"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/authentication/hooks/auth-provider";
import { useOrganization } from "@/features/organizations/hooks/organization-context";
import { ApiError } from "@/lib/api-error";
import {
  balanceSchema,
  canViewFinance,
  ledgerPageSchema,
  withdrawalPageSchema,
  withdrawalSchema,
  type Balance,
  type LedgerTransaction,
  type Withdrawal,
} from "../model/finance";
import {
  journalLines,
  withdrawalIdOf,
  withdrawalLine,
  type JournalFilter,
  type JournalLine,
} from "../model/journal";

export const PAGE_SIZE = 20;
/** Plafond serveur de la taille de page du grand livre. */
const RANGE_PAGE_SIZE = 100;
const RANGE_MAX_PAGES = 5;

export const financeKeys = {
  all: (org: string) => ["org", org, "finance"] as const,
  balance: (org: string) => ["org", org, "finance", "balance"] as const,
  journal: (org: string, filter: JournalFilter, page: number) =>
    ["org", org, "finance", "journal", { filter, page }] as const,
  sales: (org: string, from: string, to: string) =>
    ["org", org, "finance", "sales", { from, to }] as const,
};

export function useBalance() {
  const { request } = useAuth();
  const { organizationId, orgApi, can } = useOrganization();
  return useQuery<Balance>({
    queryKey: financeKeys.balance(organizationId),
    enabled: canViewFinance(can),
    staleTime: 15_000,
    // Un retrait en cours peut aboutir ou échouer : le solde suit, comme le journal.
    refetchInterval: (query) =>
      (query.state.data?.reservedAmount ?? 0) > 0 ? 15_000 : false,
    queryFn: async ({ signal }) => {
      const result = balanceSchema.safeParse(
        await request(orgApi("/accounting/balance"), { signal }),
      );
      if (!result.success || result.data.organizationId !== organizationId)
        throw new ApiError("invalid-response");
      return result.data;
    },
  });
}

export type SalesInRange = {
  sales: LedgerTransaction[];
  /** Vrai quand la période compte plus de ventes que ce que l'on a lu : le total est alors un minimum. */
  partial: boolean;
};

/**
 * Ventes du grand livre entre deux instants (bornes incluses). Le grand livre fait foi pour
 * l'argent : c'est lui qui alimente « Aujourd'hui », jamais un rapport recalculé.
 */
export function useSalesInRange(from: Date, to: Date, enabled = true) {
  const { request } = useAuth();
  const { organizationId, orgApi, can } = useOrganization();
  const fromIso = from.toISOString();
  const toIso = to.toISOString();
  return useQuery({
    queryKey: financeKeys.sales(organizationId, fromIso, toIso),
    enabled: enabled && canViewFinance(can),
    staleTime: 30_000,
    refetchInterval: 60_000,
    queryFn: async ({ signal }): Promise<SalesInRange> => {
      const sales: LedgerTransaction[] = [];
      let partial = false;
      for (let page = 0; page < RANGE_MAX_PAGES; page += 1) {
        const result = ledgerPageSchema.safeParse(
          await request(orgApi("/accounting/ledger"), {
            signal,
            query: {
              type: "SALE",
              from: fromIso,
              to: toIso,
              page: String(page),
              size: String(RANGE_PAGE_SIZE),
            },
          }),
        );
        if (!result.success) throw new ApiError("invalid-response");
        sales.push(...result.data.content);
        if (page + 1 >= result.data.totalPages) break;
        if (page + 1 === RANGE_MAX_PAGES) partial = true;
      }
      return { sales, partial };
    },
  });
}

/** Retraits lus d'avance pour le journal ; les plus anciens sont demandés un par un. */
const KNOWN_WITHDRAWALS = 100;

export type JournalPage = {
  lines: JournalLine[];
  totalPages: number;
  /** Vrai tant qu'un retrait est en cours : le journal se relit alors tout seul. */
  processing: boolean;
};

/**
 * Journal du gérant : une ligne par vente ou par retrait. Les montants viennent du grand livre ;
 * l'état d'un retrait vient du retrait lui-même. Les retraits sont lus avant le grand livre : si
 * l'un aboutit entre les deux lectures, il reste affiché « En cours » jusqu'à la lecture suivante
 * au lieu de disparaître.
 */
export function useJournal(filter: JournalFilter, page: number) {
  const { request } = useAuth();
  const { organizationId, orgApi, can } = useOrganization();
  return useQuery<JournalPage>({
    queryKey: financeKeys.journal(organizationId, filter, page),
    enabled: canViewFinance(can),
    placeholderData: keepPreviousData,
    refetchInterval: (query) => (query.state.data?.processing ? 15_000 : false),
    refetchIntervalInBackground: false,
    queryFn: async ({ signal }) => {
      const own = (w: Withdrawal) => {
        if (w.organizationId !== organizationId)
          throw new ApiError("invalid-response");
        return w;
      };
      const readWithdrawals = async (at: number, size: number) => {
        const result = withdrawalPageSchema.safeParse(
          await request(orgApi("/withdrawals"), {
            signal,
            query: { page: String(at), size: String(size) },
          }),
        );
        if (!result.success) throw new ApiError("invalid-response");
        result.data.content.forEach(own);
        return result.data;
      };
      const isProcessing = (w: Withdrawal) => w.status === "PROCESSING";

      if (filter === "withdrawals") {
        const data = await readWithdrawals(page, PAGE_SIZE);
        return {
          lines: data.content
            .map((w) => withdrawalLine(w))
            .sort((a, b) => Date.parse(b.at) - Date.parse(a.at)),
          totalPages: data.totalPages,
          processing: data.content.some(isProcessing),
        };
      }

      const known = new Map<string, Withdrawal>();
      if (filter === "all")
        for (const w of (await readWithdrawals(0, KNOWN_WITHDRAWALS)).content)
          known.set(w.id.toLowerCase(), w);

      const ledger = ledgerPageSchema.safeParse(
        await request(orgApi("/accounting/ledger"), {
          signal,
          query: {
            page: String(page),
            size: String(PAGE_SIZE),
            ...(filter === "sales" ? { type: "SALE" } : {}),
          },
        }),
      );
      if (!ledger.success) throw new ApiError("invalid-response");

      const missing = new Set(
        ledger.data.content
          .map(withdrawalIdOf)
          .filter((id): id is string => id !== null && !known.has(id)),
      );
      await Promise.all(
        [...missing].map(async (id) => {
          const result = withdrawalSchema.safeParse(
            await request(orgApi(`/withdrawals/${id}`), { signal }),
          );
          if (!result.success) throw new ApiError("invalid-response");
          known.set(id, own(result.data));
        }),
      );
      return {
        lines: journalLines(ledger.data.content, known),
        totalPages: ledger.data.totalPages,
        processing: [...known.values()].some(isProcessing),
      };
    },
  });
}

export type WithdrawalRequest = {
  amount: number;
  currency: string;
  network: string;
  country: string;
  msisdn: string;
  recipientFirstName: string;
  recipientLastName: string;
  idempotencyKey: string;
};

/** Demande de retrait. Aucun écran ne l'appelle tant que `WITHDRAWALS_ENABLED` est faux. */
export function useRequestWithdrawal() {
  const { request } = useAuth();
  const { organizationId, orgApi } = useOrganization();
  const client = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: async (body: WithdrawalRequest) => {
      const result = withdrawalSchema.safeParse(
        await request(orgApi("/withdrawals"), { method: "POST", body }),
      );
      if (!result.success) throw new ApiError("invalid-response");
      return result.data;
    },
    onSuccess: async () => {
      toast.success("Demande de retrait envoyée.");
      await client.invalidateQueries({
        queryKey: financeKeys.all(organizationId),
      });
    },
  });
}

export function useCancelWithdrawal() {
  const { request } = useAuth();
  const { organizationId, orgApi } = useOrganization();
  const client = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: async (withdrawalId: string) =>
      request(orgApi(`/withdrawals/${withdrawalId}/cancellation`), {
        method: "POST",
      }),
    onSuccess: async () => {
      toast.success("Retrait annulé : le montant est de nouveau disponible.");
      await client.invalidateQueries({
        queryKey: financeKeys.all(organizationId),
      });
    },
  });
}
