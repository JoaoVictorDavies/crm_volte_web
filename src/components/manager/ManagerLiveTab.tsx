"use client";

import React from "react";
import {
  BellRing,
  Camera,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Navigation,
  Radio,
  Store,
  Tablet,
  Wallet,
} from "lucide-react";
import { ProductBadge } from "@/components/BrandMarks";
import {
  VISIT_STATUSES,
  formatCurrency,
  formatDateTimeBR,
  isRecentlyOnline,
} from "@/lib/constants";
import { buildGoogleMapsUrl } from "@/lib/geo";
import { formatVisitForWhatsApp, openWhatsAppShare } from "@/lib/whatsapp";
import type { CrmUser, FinancialEntry, Visit } from "@/types/crm";

interface ManagerLiveTabProps {
  users: CrmUser[];
  visits: Visit[];
  finance: FinancialEntry[];
  onQuickAlertRep: (rep: CrmUser) => void;
  onEditVisit: (visit: Visit) => void;
  onZoomPhoto: (url: string) => void;
}

export function ManagerLiveTab({
  users,
  visits,
  finance,
  onQuickAlertRep,
  onEditVisit,
  onZoomPhoto,
}: ManagerLiveTabProps) {
  const reps = users.filter((u) => u.role === "rep");
  const onlineReps = reps.filter((r) => isRecentlyOnline(r.last_seen_at, r.is_online));

  const todayStr = new Date().toISOString().slice(0, 10);
  const todayVisits = visits.filter((v) => v.created_at.slice(0, 10) === todayStr);
  const todayFluxo = todayVisits.filter((v) => v.product === "ofluxo").length;
  const todaySempre = todayVisits.filter((v) => v.product === "volte_sempre").length;

  const totalProposalsAndTech = visits.filter(
    (v) => v.status === "proposta_feita" || v.status === "visita_tecnica" || v.status === "fechado"
  ).length;

  const totalPendingPay = finance
    .filter((f) => f.status === "pending")
    .reduce((acc, f) => acc + (f.entry_type === "desconto" ? -Math.abs(f.amount) : f.amount), 0);

  const userMap = new Map(users.map((u) => [u.id, u]));

  return (
    <div className="space-y-6">
      {/* KPIs Executivos */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/55">
              Tablets Online
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
              <Radio className="w-3 h-3 animate-pulse" /> Ao vivo
            </span>
          </div>
          <p className="text-3xl font-extrabold tracking-tight text-[#2B221A] mt-2">
            {onlineReps.length}
            <span className="text-sm font-medium text-[#2B221A]/45"> / {reps.length}</span>
          </p>
          <p className="text-xs text-[#2B221A]/55 mt-1">Representantes ativos em campo</p>
        </div>

        <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/55">
              Visitas Hoje
            </span>
            <Store className="w-4 h-4 text-[#3B4E32]" />
          </div>
          <p className="text-3xl font-extrabold tracking-tight text-[#2B221A] mt-2">
            {todayVisits.length}
          </p>
          <p className="text-xs text-[#2B221A]/65 mt-1">
            <strong className="text-[#3B4E32]">O!Fluxo: {todayFluxo}</strong> ·{" "}
            <strong className="text-[#9A6708]">Volte!Sempre: {todaySempre}</strong>
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/55">
              Avançados
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold tracking-tight text-[#2B221A] mt-2">
            {totalProposalsAndTech}
          </p>
          <p className="text-xs text-[#2B221A]/55 mt-1">
            Propostas, visitas técnicas e fechados
          </p>
        </div>

        <div className="rounded-2xl bg-[#263322] text-[#FAF8F4] border border-[#3B4E32] p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#EDC36E]">
              Extrato A Pagar
            </span>
            <Wallet className="w-4 h-4 text-[#EDC36E]" />
          </div>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-2">
            {formatCurrency(totalPendingPay)}
          </p>
          <p className="text-xs text-[#FAF8F4]/70 mt-1">Diárias e comissões pendentes</p>
        </div>
      </div>

      {/* TABLETS EM CAMPO EM TEMPO REAL */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
              Monitoramento em Tempo Real
            </p>
            <h2 className="text-xl font-bold tracking-tight text-[#2B221A]">
              Representantes nos Tablets
            </h2>
          </div>
        </div>

        {reps.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-8 text-center text-sm text-[#2B221A]/60">
            Nenhum representante cadastrado ainda. Vá na aba <strong>Equipe & Acessos</strong>{" "}
            para cadastrar e liberar contas <strong>@usevolte.com.br</strong>.
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {reps.map((rep) => {
              const online = isRecentlyOnline(rep.last_seen_at, rep.is_online);
              const repTodayCount = todayVisits.filter((v) => v.rep_id === rep.id).length;
              const inStoreNow = visits.find(
                (v) => v.rep_id === rep.id && v.workflow_stage === "facade_captured"
              );
              const mapsUrl = buildGoogleMapsUrl(
                rep.current_lat,
                rep.current_lng,
                rep.current_address
              );

              return (
                <div
                  key={rep.id}
                  className={`rounded-2xl bg-white border p-4 shadow-sm space-y-3 transition ${
                    online ? "border-emerald-400/70" : "border-[#2B221A]/10 opacity-85"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            online ? "bg-emerald-500 animate-pulse" : "bg-stone-300"
                          }`}
                        />
                        <h3 className="font-bold text-sm text-[#2B221A] truncate">
                          {rep.full_name}
                        </h3>
                      </div>
                      <p className="text-xs text-[#2B221A]/55 truncate mt-0.5">{rep.email}</p>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                        online
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      {online ? "Online" : "Offline"}
                    </span>
                  </div>

                  {/* Status atual em campo */}
                  <div className="rounded-xl bg-[#FAF8F4] border border-[#2B221A]/8 p-2.5 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#2B221A]/60 flex items-center gap-1">
                        <Tablet className="w-3.5 h-3.5 text-[#3B4E32]" />
                        Visitas hoje:
                      </span>
                      <strong className="text-[#2B221A]">{repTodayCount}</strong>
                    </div>

                    {inStoreNow && (
                      <div className="rounded-lg bg-amber-100 text-amber-950 px-2.5 py-1.5 font-bold flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 shrink-0" />
                        Dentro de loja agora (fachada capturada!)
                      </div>
                    )}

                    <div className="flex items-start gap-1.5 text-[#2B221A]/70">
                      <MapPin className="w-3.5 h-3.5 text-[#D59A30] shrink-0 mt-0.5" />
                      <span className="line-clamp-2">
                        {rep.current_address ||
                          (rep.last_seen_at
                            ? `Último sinal: ${formatDateTimeBR(rep.last_seen_at)}`
                            : "Ainda não conectou no tablet")}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => onQuickAlertRep(rep)}
                      className="h-9 px-3 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-xs font-bold flex items-center gap-1.5 flex-1 justify-center"
                    >
                      <BellRing className="w-3.5 h-3.5 text-[#EDC36E]" />
                      Alerta Sonoro
                    </button>

                    {(rep.current_lat || rep.current_address) && (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="h-9 px-3 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#3B4E32] text-xs font-bold flex items-center gap-1"
                        title="Ver última localização no Google Maps"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Maps
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* FEED AO VIVO DAS ÚLTIMAS PROSPECÇÕES */}
      <section className="space-y-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
            Feed Instantâneo
          </p>
          <h2 className="text-xl font-bold tracking-tight text-[#2B221A]">
            Últimas Fachadas e Visitas Registradas
          </h2>
        </div>

        {visits.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-8 text-center text-sm text-[#2B221A]/60">
            Assim que um representante tirar uma foto da fachada no tablet, ela aparecerá
            aqui em tempo real.
          </div>
        ) : (
          <div className="space-y-2.5">
            {visits.slice(0, 12).map((v) => {
              const rep = userMap.get(v.rep_id);
              const st = VISIT_STATUSES[v.status];
              const mapsUrl = buildGoogleMapsUrl(v.latitude, v.longitude, v.address);

              return (
                <div
                  key={v.id}
                  className="rounded-2xl bg-white border border-[#2B221A]/10 p-3.5 flex flex-col sm:flex-row sm:items-center gap-3.5 shadow-sm"
                >
                  {v.facade_photo_url ? (
                    <button
                      type="button"
                      onClick={() => onZoomPhoto(v.facade_photo_url!)}
                      className="shrink-0 self-start"
                    >
                      <img
                        src={v.facade_photo_url}
                        alt={v.store_name || "Fachada"}
                        className="w-16 h-16 rounded-xl object-cover border border-[#2B221A]/10"
                      />
                    </button>
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-[#F3EFE6] flex items-center justify-center shrink-0 text-[#2B221A]/35">
                      <Camera className="w-5 h-5" />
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
                      <span className="text-xs font-semibold text-[#3B4E32]">
                        · {rep?.full_name || "Representante"}
                      </span>
                      <span className="text-[11px] text-[#2B221A]/45 ml-auto">
                        {formatDateTimeBR(v.created_at)}
                      </span>
                    </div>

                    <p className="font-bold text-sm text-[#2B221A] truncate">
                      {v.store_name || "⏳ Em visita (fachada capturada, aguardando preenchimento)"}
                    </p>
                    <p className="text-xs text-[#2B221A]/60 truncate">
                      {v.address || "Sem endereço"}
                      {v.contact_name || v.contact_phone
                        ? ` · Contato: ${v.contact_name || "—"} ${v.contact_phone || ""}`
                        : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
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
                      title="Enviar para WhatsApp / Grupo"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditVisit(v)}
                      className="h-9 px-3 rounded-xl bg-[#FAF8F4] hover:bg-[#E5E0D5] border border-[#2B221A]/12 text-xs font-bold text-[#2B221A]"
                    >
                      Detalhes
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
