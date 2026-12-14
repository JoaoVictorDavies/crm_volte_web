"use client";

import React, { useMemo, useState } from "react";
import {
  Camera,
  DollarSign,
  Edit3,
  MapPin,
  MessageCircle,
  Navigation,
  Search,
  Share2,
  Trash2,
} from "lucide-react";
import { OFluxoMark, ProductBadge, VolteSempreMark } from "@/components/BrandMarks";
import {
  ATTENDED_BY_OPTIONS,
  VISIT_STATUSES,
  formatDateTimeBR,
} from "@/lib/constants";
import { deleteVisit } from "@/lib/data-service";
import { buildGoogleMapsUrl } from "@/lib/geo";
import {
  formatDailySummaryForWhatsApp,
  formatVisitForWhatsApp,
  openWhatsAppShare,
} from "@/lib/whatsapp";
import type { CrmUser, ProductCode, Visit } from "@/types/crm";

interface ManagerVisitsTabProps {
  users: CrmUser[];
  visits: Visit[];
  onRefresh: () => void;
  onEditVisit: (visit: Visit) => void;
  onCreateCommissionFromVisit: (visit: Visit) => void;
  onZoomPhoto: (url: string) => void;
}

export function ManagerVisitsTab({
  users,
  visits,
  onRefresh,
  onEditVisit,
  onCreateCommissionFromVisit,
  onZoomPhoto,
}: ManagerVisitsTabProps) {
  const [productTab, setProductTab] = useState<"all" | ProductCode>("all");
  const [repFilter, setRepFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const reps = useMemo(() => users.filter((u) => u.role === "rep"), [users]);

  const counts = useMemo(
    () => ({
      all: visits.length,
      ofluxo: visits.filter((v) => v.product === "ofluxo").length,
      volte_sempre: visits.filter((v) => v.product === "volte_sempre").length,
    }),
    [visits]
  );

  const filtered = useMemo(() => {
    return visits.filter((v) => {
      if (productTab !== "all" && v.product !== productTab) return false;
      if (repFilter !== "all" && v.rep_id !== repFilter) return false;
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const repName = userMap.get(v.rep_id)?.full_name || "";
        const hay = `${v.store_name} ${v.address} ${v.contact_name} ${v.contact_phone} ${v.observations} ${repName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [productTab, repFilter, search, statusFilter, userMap, visits]);

  async function handleDelete(id: string) {
    if (!confirm("Remover este registro de visita permanentemente?")) return;
    setDeletingId(id);
    try {
      await deleteVisit(id);
      onRefresh();
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header + Botão Relatório WhatsApp */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
            Separação por Produto Volte
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-[#2B221A]">
            Prospecções: O!Fluxo & Volte!Sempre.
          </h2>
        </div>

        <button
          type="button"
          onClick={() =>
            openWhatsAppShare(formatDailySummaryForWhatsApp(visits, users, productTab))
          }
          className="h-11 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
        >
          <Share2 className="w-4 h-4" />
          Enviar Resumo de Hoje no WhatsApp
        </button>
      </div>

      {/* Cards de Separação O!Fluxo vs Volte!Sempre. */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setProductTab("all")}
          className={`p-3.5 rounded-2xl border-2 text-left transition ${
            productTab === "all"
              ? "bg-[#3B4E32] text-[#FAF8F4] border-[#3B4E32] shadow-sm"
              : "bg-white text-[#2B221A] border-[#2B221A]/10 hover:border-[#3B4E32]/40"
          }`}
        >
          <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
            Todos
          </span>
          <p className="text-2xl font-extrabold mt-0.5">{counts.all}</p>
        </button>

        <button
          type="button"
          onClick={() => setProductTab("ofluxo")}
          className={`p-3.5 rounded-2xl border-2 text-left transition ${
            productTab === "ofluxo"
              ? "bg-[#263322] text-[#FAF8F4] border-[#3B4E32] shadow-sm"
              : "bg-white text-[#2B221A] border-[#2B221A]/10 hover:border-[#3B4E32]/40"
          }`}
        >
          <div className="flex items-center gap-2">
            <OFluxoMark className="w-5 h-5" />
            <span className="text-xs font-bold">O!Fluxo</span>
          </div>
          <p className="text-2xl font-extrabold mt-1">{counts.ofluxo}</p>
        </button>

        <button
          type="button"
          onClick={() => setProductTab("volte_sempre")}
          className={`p-3.5 rounded-2xl border-2 text-left transition ${
            productTab === "volte_sempre"
              ? "bg-[#FFF5D6] text-[#2B221A] border-[#D59A30] shadow-sm"
              : "bg-white text-[#2B221A] border-[#2B221A]/10 hover:border-[#D59A30]/50"
          }`}
        >
          <div className="flex items-center gap-2">
            <VolteSempreMark className="w-5 h-5" />
            <span className="text-xs font-bold">Volte!Sempre.</span>
          </div>
          <p className="text-2xl font-extrabold mt-1">{counts.volte_sempre}</p>
        </button>
      </div>

      {/* Barra de Filtros */}
      <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-3.5 grid sm:grid-cols-3 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-[#2B221A]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar loja, rua, contato ou rep..."
            className="w-full h-11 pl-10 pr-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/12 text-sm focus:outline-none focus:border-[#3B4E32]"
          />
        </div>

        <select
          value={repFilter}
          onChange={(e) => setRepFilter(e.target.value)}
          className="h-11 px-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/12 text-sm font-medium text-[#2B221A]"
        >
          <option value="all">Todos os representantes</option>
          {reps.map((r) => (
            <option key={r.id} value={r.id}>
              {r.full_name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-11 px-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/12 text-sm font-medium text-[#2B221A]"
        >
          <option value="all">Todos os status</option>
          {Object.values(VISIT_STATUSES).map((st) => (
            <option key={st.value} value={st.value}>
              {st.label}
            </option>
          ))}
        </select>
      </div>

      {/* Lista de Prospecções */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white border border-[#2B221A]/10 p-10 text-center text-sm text-[#2B221A]/60">
          Nenhuma prospecção encontrada para os filtros selecionados.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-3.5">
          {filtered.map((v) => {
            const rep = userMap.get(v.rep_id);
            const st = VISIT_STATUSES[v.status];
            const attended = ATTENDED_BY_OPTIONS.find(
              (o) => o.value === v.attended_by
            )?.label;
            const mapsUrl = buildGoogleMapsUrl(v.latitude, v.longitude, v.address);

            return (
              <article
                key={v.id}
                className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="flex gap-3.5">
                  {v.facade_photo_url ? (
                    <button
                      type="button"
                      onClick={() => onZoomPhoto(v.facade_photo_url!)}
                      className="shrink-0 self-start"
                    >
                      <img
                        src={v.facade_photo_url}
                        alt={v.store_name || "Fachada"}
                        className="w-24 h-24 rounded-xl object-cover border border-[#2B221A]/10"
                      />
                    </button>
                  ) : (
                    <div className="w-24 h-24 rounded-xl bg-[#F3EFE6] flex items-center justify-center shrink-0 text-[#2B221A]/30">
                      <Camera className="w-7 h-7" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <ProductBadge product={v.product} size="xs" />
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${st.badgeClass}`}
                      >
                        {st.shortLabel}
                      </span>
                    </div>

                    <h3 className="font-bold text-base text-[#2B221A] truncate">
                      {v.store_name || "Fachada aguardando preenchimento"}
                    </h3>

                    <p className="text-xs font-semibold text-[#3B4E32]">
                      Rep: {rep?.full_name || "—"} · {formatDateTimeBR(v.created_at)}
                    </p>

                    {v.address && (
                      <p className="text-xs text-[#2B221A]/65 flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#D59A30] shrink-0" />
                        <span className="truncate">{v.address}</span>
                      </p>
                    )}

                    <div className="text-xs text-[#2B221A]/75 space-y-0.5">
                      {(v.contact_name || v.contact_phone) && (
                        <p>
                          <strong>Contato:</strong> {v.contact_name || "—"}{" "}
                          {v.contact_phone ? `(${v.contact_phone})` : ""}
                        </p>
                      )}
                      {attended && (
                        <p>
                          <strong>Quem atendeu:</strong> {attended}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {(v.return_date ||
                  v.owner_usual_days ||
                  v.observations ||
                  v.status === "visita_tecnica") && (
                  <div className="rounded-xl bg-[#FAF8F4] border border-[#2B221A]/8 px-3 py-2 text-xs text-[#2B221A]/80 space-y-1">
                    {v.return_date && (
                      <p className="font-semibold text-[#3B4E32]">
                        📅 Agendado: {formatDateTimeBR(v.return_date)}
                      </p>
                    )}
                    {v.status === "visita_tecnica" && (
                      <p className="font-bold text-emerald-800">
                        🛠️ Visita Técnica ·{" "}
                        {v.monthly_fee_paid
                          ? "Mensalidade PAGA confirmada ✅"
                          : "Atenção: mensalidade não confirmada"}
                      </p>
                    )}
                    {v.owner_usual_days && (
                      <p className="font-semibold text-orange-800">
                        🕒 Dono costuma estar: {v.owner_usual_days}
                      </p>
                    )}
                    {v.observations && <p>{v.observations}</p>}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[#2B221A]/8">
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="h-9 px-3 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#3B4E32] text-xs font-bold flex items-center gap-1"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Maps
                  </a>

                  <button
                    type="button"
                    onClick={() =>
                      openWhatsAppShare(formatVisitForWhatsApp(v, rep?.full_name))
                    }
                    className="h-9 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Grupo WA
                  </button>

                  <button
                    type="button"
                    onClick={() => onCreateCommissionFromVisit(v)}
                    className="h-9 px-3 rounded-xl bg-[#FDF3DF] hover:bg-[#F7E3B8] text-[#8C5A00] text-xs font-bold flex items-center gap-1"
                    title="Lançar comissão desta loja no extrato do representante"
                  >
                    <DollarSign className="w-3.5 h-3.5" />
                    Comissão
                  </button>

                  <button
                    type="button"
                    onClick={() => onEditVisit(v)}
                    className="h-9 px-2.5 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/12 hover:bg-[#F3EFE6] text-[#2B221A] text-xs font-bold ml-auto"
                    title="Editar visita"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={deletingId === v.id}
                    onClick={() => handleDelete(v.id)}
                    className="h-9 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold"
                    title="Excluir visita"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
