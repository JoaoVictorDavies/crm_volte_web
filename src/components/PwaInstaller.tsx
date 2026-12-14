"use client";

import React, { useEffect, useState } from "react";
import { Download, Share, Smartphone, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const DISMISS_KEY = "volte_crm_pwa_dismissed_v1";

export function PwaInstaller() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIos, setIsIos] = useState(false);
  const [isStandalone, setIsStandalone] = useState(true);
  const [dismissed, setDismissed] = useState(true);
  const [showIosGuide, setShowIosGuide] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Registrar Service Worker para tornar o PWA 100% instalável
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsStandalone(standalone);

    const ua = window.navigator.userAgent || "";
    const iosDevice =
      /iPad|iPhone|iPod/i.test(ua) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    setIsIos(iosDevice);

    const wasDismissed = sessionStorage.getItem(DISMISS_KEY) === "1";
    setDismissed(wasDismissed);

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setDismissed(false);
    };

    const handleAppInstalled = () => {
      setIsStandalone(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function handleInstallClick() {
    if (deferredPrompt) {
      setInstalling(true);
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setIsStandalone(true);
        }
        setDeferredPrompt(null);
      } finally {
        setInstalling(false);
      }
      return;
    }

    if (isIos) {
      setShowIosGuide(true);
    }
  }

  function handleDismiss() {
    setDismissed(true);
    setShowIosGuide(false);
    try {
      sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // ignore
    }
  }

  if (isStandalone || dismissed) return null;
  if (!deferredPrompt && !isIos) return null;

  return (
    <>
      <div className="fixed bottom-20 md:bottom-5 left-3 right-3 sm:left-auto sm:right-5 sm:max-w-sm z-40">
        <div className="rounded-2xl bg-[#263322] text-[#FAF8F4] border border-[#D59A30]/55 shadow-volte-lg p-3.5 flex items-center gap-3">
          <img
            src="/icons/icon-192.png"
            alt="Volte CRM App"
            className="w-11 h-11 rounded-xl shrink-0 border border-white/15"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#FAF8F4] leading-tight">
              Instalar Volte CRM no aparelho
            </p>
            <p className="text-[11px] text-[#FAF8F4]/70 mt-0.5 leading-snug">
              Abra em tela cheia como aplicativo no tablet ou celular.
            </p>
          </div>
          <button
            type="button"
            disabled={installing}
            onClick={handleInstallClick}
            className="h-9 px-3 rounded-xl bg-[#D59A30] hover:bg-[#EDC36E] text-[#2B221A] text-xs font-extrabold flex items-center gap-1.5 shrink-0 transition"
          >
            <Download className="w-3.5 h-3.5" />
            {installing ? "..." : "Instalar"}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Fechar aviso de instalação"
            className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Guia rápido para iPad / iPhone (Safari) */}
      {showIosGuide && (
        <div className="fixed inset-0 z-50 bg-[#2B221A]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-3xl bg-[#FAF8F4] border border-[#2B221A]/15 p-5 shadow-volte-lg space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src="/icons/icon-192.png"
                  alt="Volte CRM"
                  className="w-10 h-10 rounded-xl"
                />
                <div>
                  <h4 className="font-bold text-sm text-[#2B221A]">
                    Instalar no iPad / iPhone
                  </h4>
                  <p className="text-[11px] text-[#2B221A]/60">
                    Apenas 2 toques no Safari
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="w-8 h-8 rounded-lg bg-[#F3EFE6] flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ol className="space-y-2.5 text-xs text-[#2B221A]/85">
              <li className="flex items-center gap-2.5 rounded-xl bg-white p-3 border border-[#2B221A]/10">
                <Share className="w-4 h-4 text-[#3B4E32] shrink-0" />
                <span>
                  1. Toque no botão <strong>Compartilhar</strong> na barra do Safari.
                </span>
              </li>
              <li className="flex items-center gap-2.5 rounded-xl bg-white p-3 border border-[#2B221A]/10">
                <Smartphone className="w-4 h-4 text-[#D59A30] shrink-0" />
                <span>
                  2. Role e toque em <strong>Adicionar à Tela de Início</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIosGuide(false)}
              className="w-full h-11 rounded-xl bg-[#3B4E32] text-[#FAF8F4] text-xs font-bold"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
