"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  BellRing,
  ClipboardList,
  LogOut,
  Radio,
  RefreshCw,
  Users,
  Wallet,
  Wifi,
  WifiOff,
} from "lucide-react";
import { VolteMark } from "@/components/BrandMarks";
import { VisitFormModal } from "@/components/VisitFormModal";
import { ManagerCommsTab } from "@/components/manager/ManagerCommsTab";
import { ManagerFinanceTab } from "@/components/manager/ManagerFinanceTab";
import { ManagerLiveTab } from "@/components/manager/ManagerLiveTab";
import { ManagerUsersTab } from "@/components/manager/ManagerUsersTab";
import { ManagerVisitsTab } from "@/components/manager/ManagerVisitsTab";
import {
  fetchAllUsers,
  fetchFinancialEntries,
  fetchSoundAlerts,
  fetchTenant,
  fetchVisits,
  subscribeRealtime,
} from "@/lib/data-service";
import { isSupabaseConfigured } from "@/lib/supabase";
import type {
  CrmUser,
  FinancialEntry,
  SafeRepSession,
  SoundAlert,
  Tenant,
  Visit,
} from "@/types/crm";

interface ManagerDashboardProps {
  session: SafeRepSession;
  onLogout: () => void;
}

type ManagerTab = "live" | "visits" | "users" | "finance" | "comms";

const NAV_ITEMS: { id: ManagerTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "live", label: "Ao Vivo", icon: Radio },
  { id: "visits", label: "Prospecções", icon: ClipboardList },
  { id: "users", label: "Equipe & PIX", icon: Users },
  { id: "finance", label: "Extrato", icon: Wallet },
  { id: "comms", label: "Alertas & WA", icon: BellRing },
];

export function ManagerDashboard({ session, onLogout }: ManagerDashboardProps) {
  const [activeTab, setActiveTab] = useState<ManagerTab>("live");
  const [users, setUsers] = useState<CrmUser[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [finance, setFinance] = useState<FinancialEntry[]>([]);
  const [alerts, setAlerts] = useState<SoundAlert[]>([]);
  const [tenant, setTenant] = useState<Tenant>({
    id: session.tenant_id,
    name: "Volte.",
    allowed_rep_domain: "usevolte.com.br",
    whatsapp_group_name: "Equipe Comercial Volte.",
    whatsapp_group_url: "",
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Interações entre abas
  const [editingVisit, setEditingVisit] = useState<Visit | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [preselectedAlertRepId, setPreselectedAlertRepId] = useState<string | null>(null);
  const [prefillFinanceVisit, setPrefillFinanceVisit] = useState<Visit | null>(null);

  const loadAll = useCallback(
    async (silent = false) => {
      if (!silent) setRefreshing(true);
      try {
        const [u, v, f, a, t] = await Promise.all([
          fetchAllUsers(session.tenant_id),
          fetchVisits({ tenantId: session.tenant_id }),
          fetchFinancialEntries(session.tenant_id),
          fetchSoundAlerts(session.tenant_id),
          fetchTenant(session.tenant_id),
        ]);
        setUsers(u);
        setVisits(v);
        setFinance(f);
        setAlerts(a);
        setTenant(t);
      } catch {
        // ignore transient network errors
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session.tenant_id]
  );

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Atualização em tempo real (Supabase Realtime ou BroadcastChannel)
  useEffect(() => {
    const unsubscribe = subscribeRealtime(session.tenant_id, {
      onUsersChange: () => loadAll(true),
      onVisitsChange: () => loadAll(true),
      onFinanceChange: () => loadAll(true),
      onAlertsChange: () => loadAll(true),
    });
    // Refresco suave periódico para manter indicador Online de tablets preciso
    const timer = setInterval(() => loadAll(true), 25000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [loadAll, session.tenant_id]);

  return (
    <div className="min-h-[100dvh] bg-[#FAF8F4] flex flex-col lg:flex-row">
      {/* SIDEBAR DESKTOP — ESTÉTICA VOLTE VERDE PROFUNDO */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#2A3824] text-[#FAF8F4] border-r border-[#3B4E32] sticky top-0 h-screen">
        <div className="p-5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <VolteMark className="w-9 h-9" />
            <div>
              <span className="text-lg font-semibold tracking-[-0.05em] block leading-none">
                Volte.
              </span>
              <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#EDC36E]">
                Painel Manager
              </span>
            </div>
          </div>
        </div>

        <nav className="p-3 space-y-1 flex-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full h-11 px-3.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition ${
                  active
                    ? "bg-[#3B4E32] text-[#FAF8F4] shadow-sm border border-[#EDC36E]/30"
                    : "text-[#FAF8F4]/75 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? "text-[#EDC36E]" : "opacity-75"}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <p className="font-bold truncate">{session.full_name}</p>
            <p className="text-[#FAF8F4]/60 truncate text-[11px]">{session.email}</p>
          </div>

          <div className="flex items-center justify-between gap-2">
            {isSupabaseConfigured ? (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                <Wifi className="w-3.5 h-3.5" /> Tempo Real
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#EDC36E]">
                <WifiOff className="w-3.5 h-3.5" /> Demo Local
              </span>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>
        </div>
      </aside>

      {/* HEADER MOBILE/TABLET */}
      <header className="lg:hidden sticky top-0 z-30 pt-safe bg-[#2A3824] text-[#FAF8F4] border-b border-white/10">
        <div className="px-4 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <VolteMark className="w-8 h-8" />
            <div>
              <span className="font-bold text-sm leading-none block">Volte. Manager</span>
              <span className="text-[10px] text-[#EDC36E]">{session.email}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => loadAll()}
              className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center"
              aria-label="Atualizar dados"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="h-9 px-3 rounded-xl bg-white/10 text-xs font-bold flex items-center gap-1"
            >
              <LogOut className="w-3.5 h-3.5" /> Sair
            </button>
          </div>
        </div>

        <div className="px-3 pb-2.5 flex gap-1.5 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition ${
                  active
                    ? "bg-[#D59A30] text-[#2B221A]"
                    : "bg-white/10 text-[#FAF8F4]/80"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
        {!isSupabaseConfigured && (
          <div className="mb-5 rounded-2xl bg-[#FDF8EC] border border-[#D59A30]/45 px-4 py-3 text-xs text-[#2B221A] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Modo Demonstração Local:</strong> adicione{" "}
              <code className="px-1.5 py-0.5 rounded bg-white border">
                NEXT_PUBLIC_SUPABASE_URL
              </code>{" "}
              e{" "}
              <code className="px-1.5 py-0.5 rounded bg-white border">
                NEXT_PUBLIC_SUPABASE_ANON_KEY
              </code>{" "}
              na Vercel para sincronizar todos os tablets online em tempo real.
            </span>
          </div>
        )}

        {loading ? (
          <div className="py-20 text-center text-sm text-[#2B221A]/60">
            Carregando painel Volte...
          </div>
        ) : (
          <>
            {activeTab === "live" && (
              <ManagerLiveTab
                users={users}
                visits={visits}
                finance={finance}
                onQuickAlertRep={(rep) => {
                  setPreselectedAlertRepId(rep.id);
                  setActiveTab("comms");
                }}
                onEditVisit={(v) => setEditingVisit(v)}
                onZoomPhoto={(url) => setLightboxUrl(url)}
              />
            )}

            {activeTab === "visits" && (
              <ManagerVisitsTab
                users={users}
                visits={visits}
                onRefresh={() => loadAll()}
                onEditVisit={(v) => setEditingVisit(v)}
                onCreateCommissionFromVisit={(v) => {
                  setPrefillFinanceVisit(v);
                  setActiveTab("finance");
                }}
                onZoomPhoto={(url) => setLightboxUrl(url)}
              />
            )}

            {activeTab === "users" && (
              <ManagerUsersTab
                users={users}
                tenantId={session.tenant_id}
                currentManagerId={session.id}
                onRefresh={() => loadAll()}
              />
            )}

            {activeTab === "finance" && (
              <ManagerFinanceTab
                users={users}
                entries={finance}
                tenantId={session.tenant_id}
                currentManagerId={session.id}
                prefillVisit={prefillFinanceVisit}
                onClearPrefillVisit={() => setPrefillFinanceVisit(null)}
                onRefresh={() => loadAll()}
              />
            )}

            {activeTab === "comms" && (
              <ManagerCommsTab
                users={users}
                visits={visits}
                alerts={alerts}
                tenant={tenant}
                currentManager={{ id: session.id, full_name: session.full_name }}
                preselectedRepId={preselectedAlertRepId}
                onClearPreselectedRep={() => setPreselectedAlertRepId(null)}
                onRefresh={() => loadAll()}
              />
            )}
          </>
        )}
      </main>

      {/* MODAL EDIÇÃO DE VISITA */}
      {editingVisit && (
        <VisitFormModal
          visit={editingVisit}
          onClose={() => setEditingVisit(null)}
          onSaved={() => {
            setEditingVisit(null);
            loadAll(true);
          }}
        />
      )}

      {/* LIGHTBOX FOTO DA FACHADA */}
      {lightboxUrl && (
        <div
          onClick={() => setLightboxUrl(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <img
            src={lightboxUrl}
            alt="Foto ampliada da fachada"
            className="max-w-full max-h-[88vh] rounded-2xl shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
