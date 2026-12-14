"use client";

import React, { useEffect, useState } from "react";
import { LoginScreen } from "@/components/LoginScreen";
import { ManagerDashboard } from "@/components/ManagerDashboard";
import { RepWorkspace } from "@/components/RepWorkspace";
import { WaitingApprovalScreen } from "@/components/WaitingApprovalScreen";
import { fetchSessionUser, loginWithQuickCode } from "@/lib/data-service";
import type { SafeRepSession } from "@/types/crm";

const SESSION_STORAGE_KEY = "volte_crm_active_session_v1";

export default function HomePage() {
  const [session, setSession] = useState<SafeRepSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function boot() {
      try {
        // 1. Entrada automática se o tablet escaneou o QR Code do Manager (?codigo=XXXX)
        const params = new URLSearchParams(window.location.search);
        const urlCode = params.get("codigo") || params.get("code");
        if (urlCode) {
          const res = await loginWithQuickCode(urlCode);
          if (!cancelled && res.session) {
            setSession(res.session);
            localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(res.session));
            // Limpa a URL para ficar limpa no PWA
            const cleanUrl = window.location.pathname;
            window.history.replaceState({}, "", cleanUrl);
            setHydrated(true);
            return;
          }
        }

        // 2. Restaura sessão salva localmente e sincroniza status atualizado do banco
        const saved = localStorage.getItem(SESSION_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as SafeRepSession;
          if (parsed?.id && parsed?.email && parsed?.role) {
            if (!cancelled) setSession(parsed);
            const fresh = await fetchSessionUser(parsed.id);
            if (!cancelled && fresh) {
              setSession(fresh);
              localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(fresh));
            }
          }
        }
      } catch {
        // ignore corrupted storage
      } finally {
        if (!cancelled) setHydrated(true);
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleSessionChange(nextSession: SafeRepSession) {
    setSession(nextSession);
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
    } catch {
      // ignore
    }
  }

  function handleLogout() {
    setSession(null);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  if (!hydrated) {
    return (
      <div className="min-h-[100dvh] bg-[#F3EFE6] flex items-center justify-center text-sm font-semibold text-[#3B4E32]">
        Carregando Volte CRM...
      </div>
    );
  }

  if (!session) {
    return <LoginScreen onSuccess={handleSessionChange} />;
  }

  if (session.role === "manager") {
    return <ManagerDashboard session={session} onLogout={handleLogout} />;
  }

  if (!session.active) {
    return (
      <WaitingApprovalScreen
        session={session}
        onApproved={handleSessionChange}
        onLogout={handleLogout}
      />
    );
  }

  return <RepWorkspace session={session} onLogout={handleLogout} />;
}
