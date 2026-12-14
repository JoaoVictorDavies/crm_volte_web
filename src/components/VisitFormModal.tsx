"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Phone,
  Save,
  Store,
  User,
  X,
} from "lucide-react";
import { OFluxoMark, VolteSempreMark } from "@/components/BrandMarks";
import {
  ATTENDED_BY_OPTIONS,
  SHIFTS_QUICK,
  VISIT_STATUSES,
  WEEKDAYS_QUICK,
  formatPhoneBR,
} from "@/lib/constants";
import { buildGoogleMapsUrl } from "@/lib/geo";
import { updateVisit } from "@/lib/data-service";
import type { AttendedBy, ProductCode, Visit, VisitStatus } from "@/types/crm";

interface VisitFormModalProps {
  visit: Visit;
  onClose: () => void;
  onSaved: (updated: Visit) => void;
}

const SELECTABLE_STATUSES: VisitStatus[] = [
  "voltar_depois",
  "proposta_feita",
  "vai_pensar",
  "voltar_tal_dia",
  "dono_ausente",
  "visita_tecnica",
  "fechado",
  "sem_interesse",
];

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function VisitFormModal({ visit, onClose, onSaved }: VisitFormModalProps) {
  const [product, setProduct] = useState<ProductCode>(visit.product);
  const [storeName, setStoreName] = useState(visit.store_name || "");
  const [address, setAddress] = useState(visit.address || "");
  const [contactName, setContactName] = useState(visit.contact_name || "");
  const [contactPhone, setContactPhone] = useState(visit.contact_phone || "");
  const [attendedBy, setAttendedBy] = useState<AttendedBy>(visit.attended_by || "");
  const [status, setStatus] = useState<VisitStatus>(
    visit.status === "em_visita" ? "proposta_feita" : visit.status
  );
  const [returnDate, setReturnDate] = useState(toDatetimeLocalValue(visit.return_date));
  const [ownerUsualDays, setOwnerUsualDays] = useState(visit.owner_usual_days || "");
  const [monthlyFeePaid, setMonthlyFeePaid] = useState(Boolean(visit.monthly_fee_paid));
  const [techVisitDate, setTechVisitDate] = useState(
    toDatetimeLocalValue(visit.technical_visit_date)
  );
  const [observations, setObservations] = useState(visit.observations || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function appendQuickToken(token: string) {
    setOwnerUsualDays((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return token;
      if (trimmed.toLowerCase().includes(token.toLowerCase())) return prev;
      return `${trimmed}, ${token}`;
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!storeName.trim()) {
      setError("Informe o nome do local / estabelecimento.");
      return;
    }

    if (status === "voltar_tal_dia" && !returnDate) {
      setError("Informe a data e horário combinados para voltar.");
      return;
    }

    if (status === "dono_ausente" && !ownerUsualDays.trim()) {
      setError("Informe o dia ou período em que o dono costuma estar no local.");
      return;
    }

    if (status === "visita_tecnica") {
      if (!monthlyFeePaid) {
        setError(
          "A visita técnica SÓ pode ser agendada após confirmar o pagamento da mensalidade."
        );
        return;
      }
      if (!techVisitDate) {
        setError("Informe a data e horário agendados para a visita técnica.");
        return;
      }
    }

    setSaving(true);
    try {
      const returnIso =
        status === "visita_tecnica"
          ? techVisitDate
            ? new Date(techVisitDate).toISOString()
            : null
          : returnDate
          ? new Date(returnDate).toISOString()
          : null;

      const techIso =
        status === "visita_tecnica" && techVisitDate
          ? new Date(techVisitDate).toISOString()
          : null;

      const updated = await updateVisit(visit.id, {
        product,
        workflow_stage: "completed",
        store_name: storeName.trim(),
        address: address.trim(),
        contact_name: contactName.trim(),
        contact_phone: contactPhone.trim(),
        attended_by: attendedBy,
        status,
        return_date: returnIso,
        owner_usual_days: ownerUsualDays.trim(),
        monthly_fee_paid: status === "visita_tecnica" ? monthlyFeePaid : monthlyFeePaid,
        technical_visit_date: techIso,
        observations: observations.trim(),
      });
      onSaved(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar os dados da visita.");
    } finally {
      setSaving(false);
    }
  }

  const mapsUrl = buildGoogleMapsUrl(visit.latitude, visit.longitude, address);
  const statusMeta = VISIT_STATUSES[status];

  return (
    <div className="fixed inset-0 z-50 bg-[#2B221A]/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div className="bg-[#FAF8F4] w-full max-w-2xl rounded-t-3xl sm:rounded-3xl border border-[#2B221A]/15 shadow-volte-lg max-h-[95vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-white border-b border-[#2B221A]/10 flex items-center justify-between shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
              {visit.workflow_stage === "facade_captured"
                ? "Etapa 2 · Preencher Dados da Visita"
                : "Editar Registro de Prospecção"}
            </p>
            <h3 className="text-lg font-bold tracking-tight text-[#2B221A]">
              {storeName.trim() || "Dados da Fachada Capturada"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] flex items-center justify-center text-[#2B221A]"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="overflow-y-auto p-5 space-y-5 flex-1">
          {/* Foto da fachada + GPS */}
          <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-3.5 flex flex-col sm:flex-row gap-3.5 items-start">
            {visit.facade_photo_url ? (
              <img
                src={visit.facade_photo_url}
                alt="Foto da fachada"
                className="w-full sm:w-32 h-36 sm:h-28 rounded-xl object-cover border border-[#2B221A]/10 shrink-0"
              />
            ) : (
              <div className="w-full sm:w-32 h-28 rounded-xl bg-[#F3EFE6] flex items-center justify-center text-xs text-[#2B221A]/50 shrink-0">
                Sem foto
              </div>
            )}
            <div className="flex-1 min-w-0 w-full space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3B4E32]">
                  <MapPin className="w-4 h-4 text-[#D59A30]" />
                  Localização capturada
                </span>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#3B4E32] hover:underline"
                >
                  Google Maps
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Endereço da loja (puxado pelo GPS ou digite)"
                className="w-full px-3 py-2.5 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/12 text-sm text-[#2B221A] focus:outline-none focus:border-[#3B4E32]"
              />
              {visit.latitude && visit.longitude && (
                <p className="text-[11px] text-[#2B221A]/50">
                  GPS salvo online: {visit.latitude.toFixed(5)}, {visit.longitude.toFixed(5)}
                </p>
              )}
            </div>
          </div>

          {/* Produto Representado */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/70 mb-2">
              Produto apresentado na visita
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setProduct("ofluxo")}
                className={`p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 transition ${
                  product === "ofluxo"
                    ? "bg-[#263322] text-[#FAF8F4] border-[#3B4E32] shadow-md"
                    : "bg-white text-[#2B221A] border-[#2B221A]/12 hover:border-[#3B4E32]/40"
                }`}
              >
                <OFluxoMark className="w-9 h-9 shrink-0" />
                <div>
                  <div className="font-bold text-sm">O!Fluxo</div>
                  <div
                    className={`text-[11px] ${
                      product === "ofluxo" ? "text-[#FAF8F4]/75" : "text-[#2B221A]/55"
                    }`}
                  >
                    Alimentação / Delivery
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setProduct("volte_sempre")}
                className={`p-3.5 rounded-2xl border-2 text-left flex items-center gap-3 transition ${
                  product === "volte_sempre"
                    ? "bg-[#FFF6DA] text-[#2B221A] border-[#D59A30] shadow-md"
                    : "bg-white text-[#2B221A] border-[#2B221A]/12 hover:border-[#D59A30]/50"
                }`}
              >
                <VolteSempreMark className="w-9 h-9 shrink-0" />
                <div>
                  <div className="font-bold text-sm">Volte!Sempre.</div>
                  <div className="text-[11px] text-[#2B221A]/65">Varejo / Caixa / Estoque</div>
                </div>
              </button>
            </div>
          </div>

          {/* Nome do local */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/70 mb-1.5">
              Nome do local / estabelecimento *
            </label>
            <div className="relative">
              <Store className="w-5 h-5 text-[#3B4E32]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                placeholder="Ex: Restaurante Sabor Curitibano / Perfumaria Bela"
                className="w-full h-12 pl-11 pr-4 rounded-xl bg-white border border-[#2B221A]/15 text-base font-medium focus:outline-none focus:border-[#3B4E32]"
              />
            </div>
          </div>

          {/* Telefone + Nome de quem é o telefone */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/70 mb-1.5">
                Telefone / WhatsApp
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[#3B4E32]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(formatPhoneBR(e.target.value))}
                  placeholder="(41) 99999-9999"
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-white border border-[#2B221A]/15 text-base focus:outline-none focus:border-[#3B4E32]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/70 mb-1.5">
                De quem é esse telefone?
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#3B4E32]/60 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Ex: Marcos (Dono) / Carla (Gerente)"
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-white border border-[#2B221A]/15 text-base focus:outline-none focus:border-[#3B4E32]"
                />
              </div>
            </div>
          </div>

          {/* Quem atendeu */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/70 mb-2">
              Quem atendeu na visita?
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ATTENDED_BY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAttendedBy(opt.value)}
                  className={`h-11 rounded-xl font-semibold text-sm border transition ${
                    attendedBy === opt.value
                      ? "bg-[#3B4E32] text-[#FAF8F4] border-[#3B4E32]"
                      : "bg-white text-[#2B221A] border-[#2B221A]/15 hover:bg-[#F3EFE6]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Status da Loja */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/70 mb-2">
              Status da loja *
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {SELECTABLE_STATUSES.map((stKey) => {
                const st = VISIT_STATUSES[stKey];
                const selected = status === stKey;
                return (
                  <button
                    key={stKey}
                    type="button"
                    onClick={() => setStatus(stKey)}
                    className={`p-3 rounded-xl border-2 text-left transition ${
                      selected
                        ? "border-[#3B4E32] bg-[#EEF3EA] shadow-sm"
                        : "border-[#2B221A]/12 bg-white hover:border-[#2B221A]/25"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: st.dotColor }}
                      />
                      <span className="font-bold text-sm text-[#2B221A] leading-tight">
                        {st.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#2B221A]/60 mt-1 leading-snug">
                      {st.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Campos condicionais conforme Status */}
          {statusMeta.needsOwnerDays && (
            <div className="rounded-2xl bg-orange-50 border border-orange-200 p-4 space-y-3">
              <label className="block text-xs font-bold uppercase tracking-[0.08em] text-orange-900">
                Dia e horário que o dono costuma estar *
              </label>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAYS_QUICK.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => appendQuickToken(day)}
                    className="px-2.5 py-1.5 rounded-lg bg-white border border-orange-300 text-xs font-bold text-orange-900 hover:bg-orange-100"
                  >
                    + {day}
                  </button>
                ))}
                {SHIFTS_QUICK.map((shift) => (
                  <button
                    key={shift}
                    type="button"
                    onClick={() => appendQuickToken(shift)}
                    className="px-2.5 py-1.5 rounded-lg bg-orange-100 border border-orange-300 text-xs font-bold text-orange-950 hover:bg-orange-200"
                  >
                    + {shift}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={ownerUsualDays}
                onChange={(e) => setOwnerUsualDays(e.target.value)}
                placeholder="Ex: Ter e Qui à tarde após 14h"
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-orange-300 text-sm text-[#2B221A] focus:outline-none focus:border-orange-500"
              />
            </div>
          )}

          {statusMeta.needsReturnDate && (
            <div className="rounded-2xl bg-white border border-[#2B221A]/15 p-4 space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.08em] text-[#3B4E32]">
                <Calendar className="w-4 h-4 text-[#D59A30]" />
                {status === "voltar_tal_dia"
                  ? "Data e hora combinadas na agenda *"
                  : "Agendar data de retorno na agenda (opcional)"}
              </label>
              <input
                type="datetime-local"
                value={returnDate}
                onChange={(e) => setReturnDate(e.target.value)}
                className="w-full h-12 px-3.5 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-base font-medium text-[#2B221A] focus:outline-none focus:border-[#3B4E32]"
              />
            </div>
          )}

          {/* REGRA CRÍTICA: VISITA TÉCNICA SÓ APÓS PAGAR MENSALIDADE */}
          {statusMeta.needsTechVisitRule && (
            <div className="rounded-2xl bg-amber-50 border-2 border-amber-400 p-4 space-y-3.5">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sm text-amber-950">
                    REGRA OBRIGATÓRIA: Visita Técnica somente após pagamento da mensalidade
                  </h4>
                  <p className="text-xs text-amber-900/85 mt-0.5 leading-relaxed">
                    Não agende visita técnica de implantação antes de o cliente
                    confirmar o pagamento da primeira mensalidade da Volte.
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-3 p-3 rounded-xl bg-white border border-amber-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={monthlyFeePaid}
                  onChange={(e) => setMonthlyFeePaid(e.target.checked)}
                  className="w-5 h-5 accent-[#3B4E32] rounded"
                />
                <span className="text-sm font-bold text-[#2B221A]">
                  Confirmo que o cliente JÁ PAGOU a mensalidade
                </span>
                {monthlyFeePaid && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 ml-auto shrink-0" />
                )}
              </label>

              <div>
                <label className="block text-xs font-bold uppercase tracking-[0.08em] text-amber-950 mb-1.5">
                  Data e hora da Visita Técnica *
                </label>
                <input
                  type="datetime-local"
                  value={techVisitDate}
                  onChange={(e) => setTechVisitDate(e.target.value)}
                  className="w-full h-12 px-3.5 rounded-xl bg-white border border-amber-300 text-base font-medium text-[#2B221A] focus:outline-none focus:border-[#3B4E32]"
                />
              </div>
            </div>
          )}

          {/* Observações opcionais */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/70 mb-1.5">
              Observações do local (opcional)
            </label>
            <textarea
              rows={3}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Ex: Usa sistema antigo, gostou do cadastro com IA, pediu para levar tablet na terça..."
              className="w-full p-3.5 rounded-xl bg-white border border-[#2B221A]/15 text-sm text-[#2B221A] focus:outline-none focus:border-[#3B4E32]"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 font-semibold">
              {error}
            </div>
          )}
        </form>

        {/* Footer Sticky */}
        <div className="px-5 py-4 bg-white border-t border-[#2B221A]/10 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="h-12 px-5 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-sm font-semibold text-[#2B221A]"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={(e) => handleSave(e)}
            className="h-12 px-6 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-sm font-bold flex items-center gap-2 shadow-md transition disabled:opacity-60"
          >
            <Save className="w-4 h-4 text-[#EDC36E]" />
            {saving ? "Salvando online..." : "Salvar Visita"}
          </button>
        </div>
      </div>
    </div>
  );
}
