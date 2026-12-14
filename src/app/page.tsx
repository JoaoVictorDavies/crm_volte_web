"use client";

import React, { useEffect, useState } from "react";
import { LoginScreen } from "@/components/LoginScreen";
import { ManagerDashboard } from "@/components/ManagerDashboard";
import { RepWorkspace } from "@/components/RepWorkspace";
import type { SafeRepSession } from "@/types/crm";

const SESSION_STORAGE_KEY = "volte_crm_active_session_v1";

export default function HomePage() {
  const [session, setSession] = useState<SafeRepSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as SafeRepSession;
        if (parsed?.id && parsed?.email && parsed?.role) {
          setSession(parsed);
        }
      }
    } catch {
      // ignore corrupted storage
    } finally {
      setHydrated(true);
    }
  }, []);

  function handleLoginSuccess(nextSession: SafeRepSession) {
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
      <div className="min-h-screen bg-[#F3EFE6] flex items-center justify-center text-sm font-semibold text-[#3B4E32]">
        Carregando Volte. CRM...
      </div>
    );
  }

  if (!session) {
    return <LoginScreen onSuccess={handleLoginSuccess} />;
  }

  if (session.role === "manager") {
    return <ManagerDashboard session={session} onLogout={handleLogout} />;
  }

  return <RepWorkspace session={session} onLogout={handleLogout} />;
}
