"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MessageCircle,
  Plus,
  RotateCcw,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  DEFAULT_TENANT_ID,
  FINANCIAL_TYPES,
  formatCurrency,
  formatDateBR,
} from "@/lib/constants";
import {
  createFinancialEntry,
  deleteFinancialEntry,
  markAllPendingPaidForRep,
  updateFinancialEntry,
} from "@/lib/data-service";
import {
  formatFinancialStatementForWhatsApp,
  openWhatsAppShare,
} from "@/lib/whatsapp";
import type {
  CrmUser,
  FinancialEntry,
  FinancialEntryType,
  ProductCode,
  Visit,
} from "@/types/crm";

interface ManagerFinanceTabProps {
  users: CrmUser[];
  entries: FinancialEntry[];
  tenantId: string;
  currentManagerId: string;
  prefillVisit?: Visit | null;
  onClearPrefillVisit?: () => void;
  onRefresh: () => void;
}

export function ManagerFinanceTab({
  users,
  entries,
  tenantId,
  currentManagerId,
  prefillVisit,
  onClearPrefillVisit,
  onRefresh,
}: ManagerFinanceTabProps) {
  const reps = useMemo(() => users.filter((u) => u.role === "rep"), [users]);
  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  const [selectedRepFilter, setSelectedRepFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "paid">("all");
  const [copiedRepId, setCopiedRepId] = useState<string | null>(null);

  // Formulário de lançamento rápido
  const [repId, setRepId] = useState<string>(reps[0]?.id || "");
  const [entryType, setEntryType] = useState<FinancialEntryType>("diaria");
  const [product, setProduct] = useState<"geral" | ProductCode>("geral");
  const [description, setDescription] = useState("Diária de prospecção em campo");
  const [amount, setAmount] = useState("120");
  const [referenceDate, setReferenceDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [entryStatus, setEntryStatus] = useState<"pending" | "paid">("pending");
  const [visitId, setVisitId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Pré-preenche se veio de "+ Comissão" numa visita
  useEffect(() => {
    if (prefillVisit) {
      const rep = userMap.get(prefillVisit.rep_id);
      setRepId(prefillVisit.rep_id);
      setEntryType("comissao");
      setProduct(prefillVisit.product);
      setDescription(
        `Comissão ${
          prefillVisit.product === "ofluxo" ? "O!Fluxo" : "Volte!Sempre."
        } — ${prefillVisit.store_name || "Cliente"}`
      );
      setAmount(String(rep?.default_commission || 150));
      setVisitId(prefillVisit.id);
      onClearPrefillVisit?.();
    }
  }, [onClearPrefillVisit, prefillVisit, userMap]);

  useEffect(() => {
    if (!repId && reps[0]) {
      setRepId(reps[0].id);
      setAmount(String(reps[0].daily_rate || 120));
    }
  }, [repId, reps]);

  function handleQuickTypeChange(nextType: FinancialEntryType) {
    setEntryType(nextType);
    const rep = userMap.get(repId);
    if (nextType === "diaria") {
      setDescription("Diária de prospecção em campo");
      setProduct("geral");
      if (rep?.daily_rate) setAmount(String(rep.daily_rate));
    } else if (nextType === "comissao") {
      setDescription("Comissão por venda / implantação");
      if (rep?.default_commission) setAmount(String(rep.default_commission));
    } else if (nextType === "bonus") {
      setDescription("Bônus por meta atingida");
    } else {
      setDescription("Adiantamento / desconto");
    }
  }

  function handleRepSelectChange(nextRepId: string) {
    setRepId(nextRepId);
    const rep = userMap.get(nextRepId);
    if (!rep) return;
    if (entryType === "diaria" && rep.daily_rate) {
      setAmount(String(rep.daily_rate));
    } else if (entryType === "comissao" && rep.default_commission) {
      setAmount(String(rep.default_commission));
    }
  }

  async function handleCreateEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!repId) return;
    setSaving(true);
    try {
      await createFinancialEntry({
        tenant_id: tenantId || DEFAULT_TENANT_ID,
        rep_id: repId,
        visit_id: visitId,
        entry_type: entryType,
        product,
        description: description.trim() || FINANCIAL_TYPES[entryType].label,
        amount: Math.abs(Number(amount) || 0),
        status: entryStatus,
        reference_date: referenceDate,
        paid_at: entryStatus === "paid" ? new Date().toISOString() : null,
        payment_note: entryStatus === "paid" ? "Pago no lançamento" : "",
        created_by: currentManagerId,
      });
      setVisitId(null);
      onRefresh();
    } finally {
      setSaving(false);
    }
  }

  async function togglePaid(entry: FinancialEntry) {
    const nextPaid = entry.status !== "paid";
    await updateFinancialEntry(entry.id, {
      status: nextPaid ? "paid" : "pending",
      paid_at: nextPaid ? new Date().toISOString() : null,
      payment_note: nextPaid ? "Pago via PIX" : "",
    });
    onRefresh();
  }

  async function handlePayAllForRep(rep: CrmUser) {
    if (
      !confirm(
        `Confirmar pagamento de TODOS os valores pendentes de ${rep.full_name} via PIX?`
      )
    )
      return;
    await markAllPendingPaidForRep(rep.id, `Pago via PIX (${rep.pix_key || "sem chave"})`);
    onRefresh();
  }

  async function handleDelete(id: string) {
    if (!confirm("Remover este lançamento do extrato?")) return;
    await deleteFinancialEntry(id);
    onRefresh();
  }

  function copyPix(rep: CrmUser) {
    if (!rep.pix_key) return;
    navigator.clipboard?.writeText(rep.pix_key).catch(() => {});
    setCopiedRepId(rep.id);
    setTimeout(() => setCopiedRepId(null), 1800);
  }

  const signedAmount = (e: FinancialEntry) =>
    e.entry_type === "desconto" ? -Math.abs(e.amount) : Math.abs(e.amount);

  const totals = useMemo(() => {
    const filteredForTotals =
      selectedRepFilter === "all"
        ? entries
        : entries.filter((e) => e.rep_id === selectedRepFilter);

    return {
      pending: filteredForTotals
        .filter((e) => e.status === "pending")
        .reduce((acc, e) => acc + signedAmount(e), 0),
      paid: filteredForTotals
        .filter((e) => e.status === "paid")
        .reduce((acc, e) => acc + signedAmount(e), 0),
      diarias: filteredForTotals
        .filter((e) => e.entry_type === "diaria")
        .reduce((acc, e) => acc + Math.abs(e.amount), 0),
      comissoes: filteredForTotals
        .filter((e) => e.entry_type === "comissao")
        .reduce((acc, e) => acc + Math.abs(e.amount), 0),
    };
  }, [entries, selectedRepFilter]);

  const visibleEntries = useMemo(() => {
    return entries.filter((e) => {
      if (selectedRepFilter !== "all" && e.rep_id !== selectedRepFilter) return false;
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      return true;
    });
  }, [entries, selectedRepFilter, statusFilter]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
          Área Exclusiva do Manager · Controle de Pagamentos PIX
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-[#2B221A]">
          Extrato Financeiro · Diárias & Comissões
        </h2>
      </div>

      {/* KPIs do Extrato */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-[#FDF8EC] border border-[#D59A30]/45 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#8C5A00]">
            Valores a Pagar
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#2B221A] mt-1.5">
            {formatCurrency(totals.pending)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#EEF3EA] border border-[#3B4E32]/25 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#3B4E32]">
            Valores Pagos
          </span>
          <p className="text-2xl sm:text-3xl font-extrabold text-[#3B4E32] mt-1.5">
            {formatCurrency(totals.paid)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2B221A]/55">
            Total em Diárias
          </span>
          <p className="text-2xl font-extrabold text-[#2B221A] mt-1.5">
            {formatCurrency(totals.diarias)}
          </p>
        </div>
        <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-4">
          <span className="text-xs font-bold uppercase tracking-wider text-[#2B221A]/55">
            Total em Comissões
          </span>
          <p className="text-2xl font-extrabold text-[#2B221A] mt-1.5">
            {formatCurrency(totals.comissoes)}
          </p>
        </div>
      </div>

      {/* RESUMO POR REPRESENTANTE + CHAVE PIX + QUITAR */}
      {reps.length > 0 && (
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-[#2B221A]/60">
            Saldo & PIX por Representante
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {reps.map((rep) => {
              const repEntries = entries.filter((e) => e.rep_id === rep.id);
              const toPay = repEntries
                .filter((e) => e.status === "pending")
                .reduce((acc, e) => acc + signedAmount(e), 0);
              const paid = repEntries
                .filter((e) => e.status === "paid")
                .reduce((acc, e) => acc + signedAmount(e), 0);

              return (
                <div
                  key={rep.id}
                  className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-[#2B221A] truncate">
                        {rep.full_name}
                      </h4>
                      <p className="text-[11px] text-[#2B221A]/55 truncate">
                        Diária: {formatCurrency(rep.daily_rate)} · Com.:{" "}
                        {formatCurrency(rep.default_commission)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openWhatsAppShare(
                          formatFinancialStatementForWhatsApp(rep, repEntries),
                          rep.phone
                        )
                      }
                      className="h-8 px-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold flex items-center gap-1 shrink-0"
                      title="Enviar extrato pelo WhatsApp"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Extrato
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-xl bg-[#FDF8EC] p-2.5 border border-[#D59A30]/25">
                      <span className="text-[10px] font-bold uppercase text-[#8C5A00]">
                        A Pagar
                      </span>
                      <p className="font-extrabold text-sm text-[#2B221A]">
                        {formatCurrency(toPay)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#EEF3EA] p-2.5 border border-[#3B4E32]/20">
                      <span className="text-[10px] font-bold uppercase text-[#3B4E32]">
                        Já Pago
                      </span>
                      <p className="font-extrabold text-sm text-[#3B4E32]">
                        {formatCurrency(paid)}
                      </p>
                    </div>
                  </div>

                  {/* Chave PIX */}
                  <div className="rounded-xl bg-[#FAF8F4] px-3 py-2 border border-[#2B221A]/8 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase text-[#2B221A]/50 block">
                        PIX ({rep.pix_key_type || "—"})
                      </span>
                      <span className="font-semibold text-[#2B221A] truncate block">
                        {rep.pix_key || "Sem chave cadastrada"}
                      </span>
                    </div>
                    {rep.pix_key && (
                      <button
                        type="button"
                        onClick={() => copyPix(rep)}
                        className="h-8 px-2.5 rounded-lg bg-[#D59A30] hover:bg-[#B07E20] text-[#2B221A] font-bold text-[11px] flex items-center gap-1 shrink-0"
                      >
                        {copiedRepId === rep.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedRepId === rep.id ? "Copiado" : "PIX"}
                      </button>
                    )}
                  </div>

                  {toPay > 0 && (
                    <button
                      type="button"
                      onClick={() => handlePayAllForRep(rep)}
                      className="w-full h-10 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4 text-[#EDC36E]" />
                      Marcar Tudo Como Pago ({formatCurrency(toPay)})
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* FORMULÁRIO RÁPIDO DE LANÇAMENTO */}
      <form
        onSubmit={handleCreateEntry}
        className="rounded-3xl bg-white border border-[#2B221A]/12 p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-[#D59A30]" />
            <h3 className="font-bold text-base text-[#2B221A]">
              Novo Lançamento no Extrato
            </h3>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase text-[#2B221A]/60 mb-1">
              Representante *
            </label>
            <select
              required
              value={repId}
              onChange={(e) => handleRepSelectChange(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm font-semibold"
            >
              <option value="">Selecione...</option>
              {reps.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#2B221A]/60 mb-1">
              Tipo
            </label>
            <select
              value={entryType}
              onChange={(e) =>
                handleQuickTypeChange(e.target.value as FinancialEntryType)
              }
              className="w-full h-11 px-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm font-semibold"
            >
              <option value="diaria">Diária (valor por dia)</option>
              <option value="comissao">Comissão</option>
              <option value="bonus">Bônus / Premiação</option>
              <option value="desconto">Desconto / Adiantamento</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#2B221A]/60 mb-1">
              Valor (R$) *
            </label>
            <input
              type="number"
              step="0.01"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm font-extrabold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#2B221A]/60 mb-1">
              Data Referência
            </label>
            <input
              type="date"
              value={referenceDate}
              onChange={(e) => setReferenceDate(e.target.value)}
              className="w-full h-11 px-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold uppercase text-[#2B221A]/60 mb-1">
              Descrição do lançamento
            </label>
            <input
              type="text"
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Diária campo Batel · Comissão O!Fluxo Restaurante X"
              className="w-full h-11 px-3.5 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#2B221A]/60 mb-1">
              Produto
            </label>
            <select
              value={product}
              onChange={(e) =>
                setProduct(e.target.value as "geral" | ProductCode)
              }
              className="w-full h-11 px-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm"
            >
              <option value="geral">Geral / Diária</option>
              <option value="ofluxo">O!Fluxo</option>
              <option value="volte_sempre">Volte!Sempre.</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase text-[#2B221A]/60 mb-1">
              Situação
            </label>
            <select
              value={entryStatus}
              onChange={(e) =>
                setEntryStatus(e.target.value as "pending" | "paid")
              }
              className="w-full h-11 px-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm font-semibold"
            >
              <option value="pending">A Pagar (Pendente)</option>
              <option value="paid">Já Pago</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !repId}
            className="h-11 px-6 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-xs font-bold flex items-center gap-2 shadow disabled:opacity-50"
          >
            <Plus className="w-4 h-4 text-[#EDC36E]" />
            {saving ? "Lançando..." : "Adicionar ao Extrato"}
          </button>
        </div>
      </form>

      {/* EXTRATO DETALHADO */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-base text-[#2B221A]">
            Histórico de Lançamentos ({visibleEntries.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            <select
              value={selectedRepFilter}
              onChange={(e) => setSelectedRepFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-white border border-[#2B221A]/15 text-xs font-semibold"
            >
              <option value="all">Todos representantes</option>
              {reps.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.full_name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "pending" | "paid")
              }
              className="h-9 px-3 rounded-xl bg-white border border-[#2B221A]/15 text-xs font-semibold"
            >
              <option value="all">A Pagar + Pagos</option>
              <option value="pending">Somente A Pagar</option>
              <option value="paid">Somente Pagos</option>
            </select>
          </div>
        </div>

        {visibleEntries.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-8 text-center text-sm text-[#2B221A]/60">
            Nenhum lançamento financeiro registrado ainda.
          </div>
        ) : (
          <div className="space-y-2">
            {visibleEntries.map((entry) => {
              const rep = userMap.get(entry.rep_id);
              const meta = FINANCIAL_TYPES[entry.entry_type];
              const isPaid = entry.status === "paid";

              return (
                <div
                  key={entry.id}
                  className="rounded-2xl bg-white border border-[#2B221A]/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                          isPaid
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {isPaid ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {isPaid ? "Pago" : "A Pagar"}
                      </span>
                      <span className="text-xs font-bold text-[#3B4E32]">
                        · {rep?.full_name || "Representante"}
                      </span>
                      <span className="text-[11px] text-[#2B221A]/50">
                        · {formatDateBR(entry.reference_date)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#2B221A]">
                      {entry.description}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span
                      className={`text-base font-extrabold ${
                        entry.entry_type === "desconto"
                          ? "text-rose-700"
                          : "text-[#2B221A]"
                      }`}
                    >
                      {entry.entry_type === "desconto" ? "- " : "+ "}
                      {formatCurrency(Math.abs(entry.amount))}
                    </span>

                    <button
                      type="button"
                      onClick={() => togglePaid(entry)}
                      className={`h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1 ${
                        isPaid
                          ? "bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#2B221A]"
                          : "bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4]"
                      }`}
                    >
                      {isPaid ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5" /> Reabrir
                        </>
                      ) : (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#EDC36E]" /> Pagar
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      className="h-9 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700"
                      title="Excluir lançamento"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
