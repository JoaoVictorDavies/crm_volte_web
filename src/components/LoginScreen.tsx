"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Delete,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
} from "lucide-react";
import { OFluxoMark, VolteMark, VolteSempreMark } from "@/components/BrandMarks";
import { ALLOWED_REP_DOMAIN, DEFAULT_PIN } from "@/lib/constants";
import { authenticateUser } from "@/lib/data-service";
import { unlockAudio } from "@/lib/audio";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { SafeRepSession } from "@/types/crm";

interface LoginScreenProps {
  onSuccess: (session: SafeRepSession) => void;
}

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "pin">("email");
  const [pin, setPin] = useState("");
  const [pendingName, setPendingName] = useState("");
  const [pendingRole, setPendingRole] = useState<"manager" | "rep">("rep");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    unlockAudio();
    setError("");
    setLoading(true);
    try {
      const result = await authenticateUser(email);
      if (result.status === "ok" && result.session) {
        onSuccess(result.session);
        return;
      }
      if (result.status === "needs_pin") {
        setPendingName(result.userName || email);
        setPendingRole(result.role || "manager");
        setPin("");
        setStep("pin");
        return;
      }
      setError(result.message || "Não foi possível entrar.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar.");
    } finally {
      setLoading(false);
    }
  }

  async function submitPin(nextPin: string) {
    unlockAudio();
    setError("");
    setLoading(true);
    try {
      const result = await authenticateUser(email, nextPin);
      if (result.status === "ok" && result.session) {
        onSuccess(result.session);
        return;
      }
      setPin("");
      setError(result.message || "PIN incorreto.");
    } catch (err) {
      setPin("");
      setError(err instanceof Error ? err.message : "Erro ao validar PIN.");
    } finally {
      setLoading(false);
    }
  }

  function handleKeypadPress(digit: string) {
    if (loading || pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    if (next.length === 4) {
      submitPin(next);
    }
  }

  function handleBackspace() {
    if (loading) return;
    setPin((prev) => prev.slice(0, -1));
    setError("");
  }

  return (
    <div className="min-h-[100dvh] bg-[#F3EFE6] flex flex-col justify-between">
      {/* Header minimalista estilo usevolte.com.br */}
      <header className="w-full pt-safe border-b border-[#2B221A]/10 bg-[#FAF8F4]/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 sm:px-5 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <VolteMark className="w-9 h-9 shrink-0" />
            <span className="text-lg sm:text-xl font-semibold tracking-[-0.05em] text-[#2B221A]">
              Volte.
            </span>
            <span className="ml-0.5 pl-2 border-l border-[#E5E0D5] text-[10px] sm:text-xs font-bold uppercase tracking-[0.12em] text-[#3B4E32] truncate">
              CRM Campo
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isSupabaseConfigured ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-[#E8EFE2] text-[#3B4E32] border border-[#3B4E32]/20">
                <Wifi className="w-3.5 h-3.5" />
                Online
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-semibold bg-[#FDF3DF] text-[#9A6708] border border-[#D59A30]/40">
                <WifiOff className="w-3.5 h-3.5" />
                Demo
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 md:p-8">
        <div className="w-full max-w-4xl grid md:grid-cols-2 gap-6 md:gap-8 items-center">
          {/* Coluna Editorial Volte */}
          <div className="space-y-4 sm:space-y-6">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#3B4E32] mb-2">
                Prospecção Presencial · Curitiba & Brasil
              </p>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-[-0.05em] leading-[1.06] text-[#2B221A]">
                A tecnologia se adapta ao representante.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#2B221A]/75 leading-relaxed">
                Tire a foto da fachada antes de entrar, faça sua abordagem sem
                distrações e registre tudo ao sair — com GPS, agenda e gestão em
                tempo real.
              </p>
            </div>

            {/* Cards dos 2 produtos Volte */}
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-1">
              <div className="rounded-2xl bg-[#263322] text-[#FAF8F4] p-4 border border-[#3B4E32]">
                <div className="flex items-center gap-2.5 mb-2">
                  <OFluxoMark className="w-8 h-8 shrink-0" />
                  <span className="font-bold tracking-tight text-sm">O!Fluxo</span>
                </div>
                <p className="text-xs text-[#FAF8F4]/75 leading-snug">
                  Restaurantes, bares, alimentação e delivery.
                </p>
              </div>

              <div className="rounded-2xl bg-[#FAF8F4] text-[#2B221A] p-4 border border-[#2B221A]/12">
                <div className="flex items-center gap-2.5 mb-2">
                  <VolteSempreMark className="w-8 h-8 shrink-0" />
                  <span className="font-bold tracking-tight text-sm">Volte!Sempre.</span>
                </div>
                <p className="text-xs text-[#2B221A]/70 leading-snug">
                  Varejo, comércios, caixa e gestão de estoque.
                </p>
              </div>
            </div>
          </div>

          {/* Card de Acesso */}
          <div className="bg-[#FAF8F4] rounded-3xl p-6 sm:p-8 border border-[#2B221A]/12 shadow-volte-lg">
            {step === "email" ? (
              <form onSubmit={handleEmailSubmit} className="space-y-5">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
                    <Sparkles className="w-3.5 h-3.5 text-[#D59A30]" />
                    Acesso Corporativo
                  </span>
                  <h2 className="text-2xl font-semibold tracking-[-0.04em] text-[#2B221A] mt-1">
                    Entrar no Volte CRM
                  </h2>
                  <p className="text-sm text-[#2B221A]/65 mt-1">
                    Representantes entram direto com o e-mail{" "}
                    <strong className="text-[#3B4E32]">@{ALLOWED_REP_DOMAIN}</strong>{" "}
                    liberado pela liderança.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-bold uppercase tracking-[0.08em] text-[#2B221A]/70 mb-2"
                  >
                    Seu e-mail de acesso
                  </label>
                  <div className="relative">
                    <Mail className="w-5 h-5 text-[#3B4E32]/60 absolute left-4 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError("");
                      }}
                      placeholder={`seunome@${ALLOWED_REP_DOMAIN}`}
                      className="w-full h-14 pl-12 pr-4 rounded-2xl bg-white border border-[#2B221A]/15 text-base font-medium text-[#2B221A] placeholder:text-[#2B221A]/35 focus:outline-none focus:border-[#3B4E32] focus:ring-2 focus:ring-[#D59A30]/35 transition"
                    />
                  </div>
                </div>

                {error && (
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 font-medium">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 rounded-2xl bg-[#3B4E32] hover:bg-[#2A3824] active:scale-[0.99] text-[#FAF8F4] font-semibold text-base flex items-center justify-center gap-2.5 shadow-md transition disabled:opacity-60"
                >
                  {loading ? "Verificando acesso..." : "Continuar"}
                  <ArrowRight className="w-5 h-5 text-[#EDC36E]" />
                </button>

                {!isSupabaseConfigured && (
                  <div className="rounded-2xl bg-[#F3EFE6] border border-[#E5E0D5] p-3.5 text-xs text-[#2B221A]/75 space-y-2">
                    <p className="font-bold text-[#3B4E32]">
                      Testar agora (Modo Demonstração Local):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setEmail("demo@usevolte.com.br")}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#2B221A]/15 hover:border-[#3B4E32] font-semibold text-[#2B221A] transition"
                      >
                        Representante: demo@usevolte.com.br
                      </button>
                      <button
                        type="button"
                        onClick={() => setEmail("c2mchip@gmail.com")}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-[#2B221A]/15 hover:border-[#3B4E32] font-semibold text-[#3B4E32] transition"
                      >
                        Manager: c2mchip@gmail.com (PIN {DEFAULT_PIN})
                      </button>
                    </div>
                  </div>
                )}
              </form>
            ) : (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
                      {pendingRole === "manager" ? (
                        <ShieldCheck className="w-4 h-4 text-[#D59A30]" />
                      ) : (
                        <Lock className="w-4 h-4 text-[#D59A30]" />
                      )}
                      {pendingRole === "manager" ? "Painel da Liderança" : "PIN de Acesso"}
                    </span>
                    <h2 className="text-xl font-semibold tracking-[-0.03em] text-[#2B221A] mt-0.5">
                      Olá, {pendingName}
                    </h2>
                    <p className="text-xs text-[#2B221A]/60 mt-0.5">{email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("email");
                      setPin("");
                      setError("");
                    }}
                    className="text-xs font-semibold text-[#3B4E32] underline underline-offset-4"
                  >
                    Trocar
                  </button>
                </div>

                {/* Bolinhas do PIN */}
                <div className="py-2">
                  <p className="text-center text-xs font-semibold text-[#2B221A]/60 mb-3">
                    Digite seu PIN de 4 dígitos (padrão inicial: {DEFAULT_PIN})
                  </p>
                  <div className="flex justify-center gap-3.5">
                    {[0, 1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className={`w-12 h-14 rounded-2xl border-2 flex items-center justify-center text-2xl font-bold transition ${
                          pin.length > idx
                            ? "border-[#3B4E32] bg-[#3B4E32] text-[#FAF8F4]"
                            : "border-[#2B221A]/15 bg-white text-[#2B221A]"
                        }`}
                      >
                        {pin.length > idx ? "•" : ""}
                      </div>
                    ))}
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-center text-sm text-rose-800 font-medium">
                    {error}
                  </div>
                )}

                {/* Teclado numérico tátil para tablet/mobile */}
                <div className="grid grid-cols-3 gap-2.5">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
                    <button
                      key={d}
                      type="button"
                      disabled={loading}
                      onClick={() => handleKeypadPress(d)}
                      className="h-14 rounded-2xl bg-white hover:bg-[#F3EFE6] active:scale-95 border border-[#2B221A]/12 text-xl font-bold text-[#2B221A] transition"
                    >
                      {d}
                    </button>
                  ))}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => submitPin(DEFAULT_PIN)}
                    className="h-14 rounded-2xl bg-[#F3EFE6] hover:bg-[#E5E0D5] border border-[#2B221A]/10 text-xs font-bold text-[#3B4E32] transition"
                  >
                    PIN 1234
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleKeypadPress("0")}
                    className="h-14 rounded-2xl bg-white hover:bg-[#F3EFE6] active:scale-95 border border-[#2B221A]/12 text-xl font-bold text-[#2B221A] transition"
                  >
                    0
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleBackspace}
                    aria-label="Apagar dígito"
                    className="h-14 rounded-2xl bg-white hover:bg-rose-50 active:scale-95 border border-[#2B221A]/12 flex items-center justify-center text-[#2B221A]/75 transition"
                  >
                    <Delete className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-[#2B221A]/55">
        © {new Date().getFullYear()} Volte. · Tecnologia para empreendedores · usevolte.com.br
      </footer>
    </div>
  );
}
