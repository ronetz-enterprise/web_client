"use client";

import { useState } from "react";
import { Amount, formatNumber } from "@/components/amount";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { BlockError } from "@/features/dashboard/components/block-error";
import { toUserMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { dayLabel, groupByDay } from "../model/days";
import type { Withdrawal } from "../model/finance";
import type {
  JournalFilter,
  JournalLine,
  JournalState,
} from "../model/journal";
import { useCancelWithdrawal, useJournal } from "../queries/finance";
import { Pager } from "./pager";

const time = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" });

const toneClass: Record<JournalState["tone"], string> = {
  success: "text-success-emphasized",
  warning: "text-foreground",
  danger: "text-destructive",
  neutral: "",
};

const emptyText: Record<JournalFilter, { title: string; text: string }> = {
  all: {
    title: "Aucune activité pour le moment",
    text: "Vos ventes et vos retraits apparaîtront ici dès le premier paiement d’un client.",
  },
  sales: {
    title: "Aucune vente pour le moment",
    text: "Vos ventes apparaîtront ici dès le premier paiement d’un client.",
  },
  withdrawals: {
    title: "Aucun retrait",
    text: "Vos retraits et leur avancement apparaîtront ici.",
  },
};

function LineAmount({ line }: { line: JournalLine }) {
  const sign = line.flow === "in" ? "+" : line.flow === "out" ? "−" : "";
  return (
    <span
      className={cn(
        "shrink-0 font-semibold tabular-nums",
        line.flow === "in" && "text-success-emphasized",
        line.flow === "void" && "text-muted-foreground line-through",
      )}
    >
      {sign}
      <Amount value={line.amount} />
    </span>
  );
}

export function JournalRow({
  line,
  onCancel,
}: {
  line: JournalLine;
  onCancel: (withdrawal: Withdrawal) => void;
}) {
  const { cancellable, sale, state } = line;
  return (
    <li className="flex items-start justify-between gap-4 border-b border-border py-3">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">{line.title}</span>
        <span className="text-[13px] text-muted-foreground tabular-nums">
          {time.format(new Date(line.at))}
          {sale
            ? ` · Client : ${formatNumber(sale.paid)} · Commission : ${formatNumber(sale.commission)}`
            : null}
          {state ? (
            <>
              {" · "}
              <span className={toneClass[state.tone]}>{state.label}</span>
            </>
          ) : null}
        </span>
        {cancellable ? (
          <Button
            variant="outline"
            className="mt-2 h-11 w-fit sm:h-8"
            onClick={() => onCancel(cancellable)}
          >
            Annuler ce retrait
          </Button>
        ) : null}
      </div>
      <LineAmount line={line} />
    </li>
  );
}

/** Journal du gérant : une ligne par vente ou par retrait, groupées par jour. */
export function JournalList({
  filter,
  page,
  onPage,
}: {
  filter: JournalFilter;
  page: number;
  onPage: (page: number) => void;
}) {
  const journal = useJournal(filter, page);
  const cancel = useCancelWithdrawal();
  const [toCancel, setToCancel] = useState<Withdrawal | null>(null);

  if (journal.isError)
    return (
      <BlockError error={journal.error} retry={() => void journal.refetch()} />
    );
  if (journal.isPending)
    return (
      <div
        role="status"
        aria-label="Chargement en cours"
        className="flex flex-col gap-1"
      >
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-14 rounded-md" />
        ))}
      </div>
    );

  const { lines, totalPages } = journal.data;
  const days = groupByDay(lines.map((line) => ({ line, createdAt: line.at })));

  return (
    <div className="flex flex-col gap-6">
      {days.map(({ day, items }) => (
        <section key={day} aria-labelledby={`journal-${day}`}>
          <h3
            id={`journal-${day}`}
            className="border-b border-border pb-2 text-[13px] text-muted-foreground first-letter:uppercase"
          >
            {dayLabel(day)}
          </h3>
          <ul>
            {items.map(({ line }) => (
              <JournalRow key={line.id} line={line} onCancel={setToCancel} />
            ))}
          </ul>
        </section>
      ))}
      {days.length === 0 ? (
        <Empty className="border">
          <EmptyHeader>
            <EmptyTitle>
              {totalPages > 1
                ? "Rien à afficher sur cette page"
                : emptyText[filter].title}
            </EmptyTitle>
            <EmptyDescription>
              {totalPages > 1
                ? "La suite de votre activité est sur les autres pages."
                : emptyText[filter].text}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : null}
      <Pager
        page={page}
        totalPages={totalPages}
        busy={journal.isFetching}
        onChange={onPage}
      />
      <AlertDialog
        open={toCancel !== null}
        onOpenChange={(open) => !open && !cancel.isPending && setToCancel(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Annuler ce retrait ?</AlertDialogTitle>
            <AlertDialogDescription>
              {toCancel
                ? `${formatNumber(toCancel.amount)} FCFA redeviennent disponibles tout de suite.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {cancel.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {toUserMessage(cancel.error)}
            </p>
          ) : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancel.isPending}>
              Garder le retrait
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={cancel.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (!toCancel) return;
                cancel.mutate(toCancel.id, {
                  onSuccess: () => setToCancel(null),
                });
              }}
            >
              {cancel.isPending ? "Annulation…" : "Annuler le retrait"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
