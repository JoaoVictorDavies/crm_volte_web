"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Camera,
  Delete,
  KeyRound,
  Lock,
  Mail,
  QrCode,
  ShieldCheck,
  Sparkles,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { OFluxoMark, VolteMark, VolteSempreMark } from "@/components/BrandMarks";
import { ALLOWED_REP_DOMAIN, DEFAULT_PIN } from "@/lib/constants";
import { authenticateUser, loginWithQuickCode } from "@/lib/data-service";
import { unlockAudio } from "@/lib/audio";
import { isSupabaseConfigured } from "@/lib/supabase";
import type { SafeRepSession } from "@/types/crm";

interface LoginScreenProps {
  onSuccess: (session: SafeRepSession) => void;
}

type LoginMode = "email" | "code";

export function LoginScreen({ onSuccess }: LoginScreenProps) {
  const [mode, setMode] = useState<LoginMode>("email");
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "pin">("email");
  const [pin, setPin] = useState("");
  const [pendingName, setPendingName] = useState("");
  const [pendingRole, setPendingRole] = useState<"manager" | "rep">("rep");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Modo Código / Leitor de QR Code
  const [quickCode, setQuickCode] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerMsg, setScannerMsg] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScannerOpen(false);
  };

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    unlockAudio();
    setError("");
    setLoading(true);
    try {
      const result = await authenticateUser(email);
      if ((result.status === "ok" || result.status === "waiting") && result.session) {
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
      if ((result.status === "ok" || result.status === "waiting") && result.session) {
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

  async function handleCodeLogin(codeValue: string) {
    unlockAudio();
    setError("");
    setLoading(true);
    try {
      const result = await loginWithQuickCode(codeValue);
      if ((result.status === "ok" || result.status === "waiting") && result.session) {
        stopCamera();
        onSuccess(result.session);
        return;
      }
      setError(result.message || "Código não encontrado.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar com código.");
    } finally {
      setLoading(false);
    }
  }

  async function startQrScanner() {
    setError("");
    setScannerMsg("");
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError(
        "Câmera indisponível neste navegador. Você pode digitar o código de 4 dígitos ou ler o QR com a câmera normal do tablet."
      );
      return;
    }

    const BarcodeDetectorCtor = (
      window as unknown as {
        BarcodeDetector?: new (opts: { formats: string[] }) => {
          detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
        };
      }
    ).BarcodeDetector;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setScannerOpen(true);

      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 100);

      if (!BarcodeDetectorCtor) {
        setScannerMsg(
          "Dica: se a leitura automática não disparar neste navegador, aponte a câmera nativa do tablet para o QR Code ou digite os 4 dígitos abaixo."
        );
        return;
      }

      const detector = new BarcodeDetectorCtor({ formats: ["qr_code"] });
      const scanLoop = async () => {
        if (!streamRef.current || !videoRef.current) return;
        try {
          if (videoRef.current.readyState >= 2) {
            const codes = await detector.detect(videoRef.current);
            if (codes.length > 0 && codes[0].rawValue) {
              stopCamera();
              await handleCodeLogin(codes[0].rawValue);
              return;
            }
          }
        } catch {
          // ignore frame detection error
        }
        if (streamRef.current) {
          requestAnimationFrame(scanLoop);
        }
      };
      requestAnimationFrame(scanLoop);
    } catch {
      setError(
        "Permissão de câmera negada. Digite o código de 4 dígitos exibido no painel do Manager."
      );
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
          <div className="bg-[#FAF8F4] rounded-3xl p-6 sm:p-8 border border-[#2B221A]/12 shadow-volte-lg space-y-5">
            {/* Abas: E-mail vs Código/QR do Gestor */}
            {step === "email" && (
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#F3EFE6] border border-[#2B221A]/8">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setMode("email");
                    setError("");
                  }}
                  className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    mode === "email"
                      ? "bg-white text-[#2B221A] shadow-sm"
                      : "text-[#2B221A]/65"
                  }`}
                >
                  <Mail className="w-3.5 h-3.5 text-[#3B4E32]" />
                  Entrar com E-mail
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("code");
                    setError("");
                  }}
                  className={`h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                    mode === "code"
                      ? "bg-white text-[#2B221A] shadow-sm"
                      : "text-[#2B221A]/65"
                  }`}
                >
                  <QrCode className="w-3.5 h-3.5 text-[#D59A30]" />
                  Código / QR Gestor
                </button>
              </div>
            )}

            {step === "email" && mode === "email" && (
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
                    Digite seu e-mail{" "}
                    <strong className="text-[#3B4E32]">@{ALLOWED_REP_DOMAIN}</strong> ou
                    Gmail para entrar. Novos acessos entram direto na fila de liberação.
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
                  {loading ? "Entrando..." : "Entrar"}
                  <ArrowRight className="w-5 h-5 text-[#EDC36E]" />
                </button>
              </form>
            )}

            {step === "email" && mode === "code" && (
              <div className="space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
                    <KeyRound className="w-3.5 h-3.5 text-[#D59A30]" />
                    Entrada Direta no Tablet
                  </span>
                  <h2 className="text-xl font-semibold tracking-[-0.04em] text-[#2B221A] mt-1">
                    Ler QR Code ou digitar código
                  </h2>
                  <p className="text-xs text-[#2B221A]/65 mt-1">
                    Leia o QR exibido no painel do Manager ou digite os 4 dígitos para
                    entrar direto com conta <strong>@usevolte.com.br</strong> liberada.
                  </p>
                </div>

                {scannerOpen ? (
                  <div className="relative rounded-2xl overflow-hidden bg-black aspect-square max-h-64 mx-auto border-2 border-[#D59A30]">
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="absolute top-2.5 right-2.5 w-9 h-9 rounded-xl bg-black/65 text-white flex items-center justify-center"
                    >
                      <X className="w-5 h-5" />
                    </button>
                    <div className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[11px] px-3 py-2 text-center">
                      Aponte para o QR Code no painel do Manager...
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={startQrScanner}
                    className="w-full h-14 rounded-2xl bg-[#263322] hover:bg-[#3B4E32] text-[#FAF8F4] font-bold text-sm flex items-center justify-center gap-2.5 shadow-sm transition"
                  >
                    <Camera className="w-5 h-5 text-[#EDC36E]" />
                    Ler QR Code com a Câmera
                  </button>
                )}

                {scannerMsg && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    {scannerMsg}
                  </p>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleCodeLogin(quickCode);
                  }}
                  className="space-y-3 pt-1 border-t border-[#2B221A]/10"
                >
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#2B221A]/70">
                    Ou digite o código de 4 dígitos
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={quickCode}
                    onChange={(e) => {
                      setQuickCode(e.target.value);
                      setError("");
                    }}
                    placeholder="Ex: 4829"
                    className="w-full h-14 px-4 rounded-2xl bg-white border border-[#2B221A]/15 text-2xl font-mono font-extrabold tracking-[0.3em] text-center uppercase text-[#2B221A] focus:outline-none focus:border-[#3B4E32]"
                  />

                  {error && (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-800 font-semibold">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading || quickCode.trim().length < 4}
                    className="w-full h-13 py-3.5 rounded-2xl bg-[#D59A30] hover:bg-[#B07E20] text-[#2B221A] font-extrabold text-sm flex items-center justify-center gap-2 shadow transition disabled:opacity-50"
                  >
                    {loading ? "Validando código..." : "Entrar Direto com Código"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}

            {step === "pin" && (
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

                {/* Teclado numérico tátil */}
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
