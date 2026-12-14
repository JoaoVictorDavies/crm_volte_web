"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  Radio,
  RefreshCw,
} from "lucide-react";
import { VolteMark } from "@/components/BrandMarks";
import { playAlertSound, unlockAudio } from "@/lib/audio";
import {
  fetchSessionUser,
  loginWithQuickCode,
  sendRepHeartbeat,
  subscribeRealtime,
} from "@/lib/data-service";
import type { SafeRepSession } from "@/types/crm";

interface WaitingApprovalScreenProps {
  session: SafeRepSession;
  onApproved: (updatedSession: SafeRepSession) => void;
  onLogout: () => void;
}

export function WaitingApprovalScreen({
  session,
  onApproved,
  onLogout,
}: WaitingApprovalScreenProps) {
  const [checking, setChecking] = useState(false);
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [quickCode, setQuickCode] = useState("");
  const [codeError, setCodeError] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);

  const checkStatus = useCallback(
    async (manual = false) => {
      if (manual) setChecking(true);
      try {
        const fresh = await fetchSessionUser(session.id);
        if (fresh && fresh.active) {
          unlockAudio();
          playAlertSound("chime");
          onApproved(fresh);
        }
      } finally {
        if (manual) setChecking(false);
      }
    },
    [onApproved, session.id]
  );

  // Mantém o tablet aparecendo ONLINE na fila de espera do Manager
  useEffect(() => {
    const beat = () => {
      sendRepHeartbeat(session.id, { is_online: true }).catch(() => {});
    };
    beat();
    const beatTimer = setInterval(beat, 15000);
    return () => clearInterval(beatTimer);
  }, [session.id]);

  // Escuta em tempo real (Realtime + verificação periódica de 3.5s) para liberar automaticamente
  useEffect(() => {
    const unsubscribe = subscribeRealtime(session.tenant_id, {
      onUsersChange: () => {
        checkStatus(false);
      },
    });

    const pollTimer = setInterval(() => {
      checkStatus(false);
    }, 3500);

    return () => {
      unsubscribe();
      clearInterval(pollTimer);
    };
  }, [checkStatus, session.tenant_id]);

  async function handleQuickCodeSubmit(e: React.FormEvent) {
    e.preventDefault();
    setCodeError("");
    setCodeLoading(true);
    try {
      const res = await loginWithQuickCode(quickCode);
      if (res.session && res.session.active) {
        unlockAudio();
        playAlertSound("chime");
        onApproved(res.session);
        return;
      }
      setCodeError(res.message || "Código não encontrado.");
    } finally {
      setCodeLoading(false);
    }
  }

  return (
    <div className="min-h-[100dvh] bg-[#F3EFE6] flex flex-col justify-between">
      <header className="w-full pt-safe border-b border-[#2B221A]/10 bg-[#FAF8F4]/90 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <VolteMark className="w-9 h-9" />
            <div>
              <span className="text-base font-bold tracking-tight text-[#2B221A] block leading-none">
                Volte CRM
              </span>
              <span className="text-[11px] text-[#3B4E32] font-semibold">
                Tablet conectado
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="h-10 px-3.5 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-xs font-bold text-[#2B221A] flex items-center gap-1.5"
          >
            <LogOut className="w-4 h-4" />
            Trocar conta
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-lg rounded-3xl bg-[#FAF8F4] border border-[#2B221A]/12 shadow-volte-lg p-6 sm:p-8 text-center space-y-6">
          {/* Animação calma de espera */}
          <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
            <span className="absolute inset-0 rounded-3xl bg-[#D59A30]/25 animate-ping" />
            <div className="relative w-20 h-20 rounded-3xl bg-[#263322] text-[#EDC36E] flex items-center justify-center shadow-md">
              <Clock className="w-9 h-9" />
            </div>
          </div>

          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E8EFE2] text-[#3B4E32] text-xs font-bold">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              Conectado em tempo real
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-[-0.04em] text-[#2B221A]">
              Aguardando liberação do acesso
            </h1>
            <p className="text-sm text-[#2B221A]/70 leading-relaxed max-w-md mx-auto">
              Seu tablet já entrou na fila do painel da liderança. Assim que o gestor
              concluir seu cadastro e clicar em <strong>Liberar</strong>, o CRM vai abrir
              aqui automaticamente.
            </p>
          </div>

          {/* Card do e-mail aguardando */}
          <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 text-left space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#3B4E32]">
              Acesso em preparação
            </p>
            <p className="font-bold text-base text-[#2B221A] truncate">
              {session.full_name}
            </p>
            <p className="text-xs text-[#2B221A]/65 truncate">{session.email}</p>
          </div>

          {/* Ações */}
          <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              disabled={checking}
              onClick={() => checkStatus(true)}
              className="h-12 px-5 rounded-2xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-sm font-bold flex items-center justify-center gap-2 shadow"
            >
              <RefreshCw className={`w-4 h-4 text-[#EDC36E] ${checking ? "animate-spin" : ""}`} />
              {checking ? "Verificando..." : "Verificar agora"}
            </button>

            <button
              type="button"
              onClick={() => {
                setShowCodeBox((v) => !v);
                setCodeError("");
              }}
              className="h-12 px-5 rounded-2xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#2B221A] text-sm font-bold flex items-center justify-center gap-2 border border-[#2B221A]/12"
            >
              <KeyRound className="w-4 h-4 text-[#3B4E32]" />
              Tenho um código do gestor
            </button>
          </div>

          {showCodeBox && (
            <form
              onSubmit={handleQuickCodeSubmit}
              className="rounded-2xl bg-white border border-[#2B221A]/12 p-4 space-y-3 text-left"
            >
              <label className="block text-xs font-bold uppercase tracking-wider text-[#3B4E32]">
                Digite o código de 4 dígitos exibido no painel Manager
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={12}
                  value={quickCode}
                  onChange={(e) => {
                    setQuickCode(e.target.value);
                    setCodeError("");
                  }}
                  placeholder="Ex: 4829"
                  className="flex-1 h-12 px-4 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-lg font-mono font-bold tracking-widest text-center uppercase"
                />
                <button
                  type="submit"
                  disabled={codeLoading || quickCode.trim().length < 4}
                  className="h-12 px-5 rounded-xl bg-[#D59A30] hover:bg-[#B07E20] text-[#2B221A] font-extrabold text-sm flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Entrar
                </button>
              </div>
              {codeError && (
                <p className="text-xs font-semibold text-rose-700">{codeError}</p>
              )}
            </form>
          )}

          <p className="text-[11px] text-[#2B221A]/50">
            Você pode deixar esta tela aberta — ela atualiza sozinha assim que for liberada.
          </p>
        </div>
      </main>
    </div>
  );
}
