"use client";

import React, { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  MessageCircle,
  QrCode,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { createQuickAccessAccount } from "@/lib/data-service";
import { openWhatsAppShare } from "@/lib/whatsapp";
import type { CrmUser, ProductFocus } from "@/types/crm";

interface QuickAccessModalProps {
  tenantId: string;
  onClose: () => void;
  onCreated: () => void;
}

export function QuickAccessModal({
  tenantId,
  onClose,
  onCreated,
}: QuickAccessModalProps) {
  const [customName, setCustomName] = useState("");
  const [productFocus, setProductFocus] = useState<ProductFocus>("ambos");
  const [generating, setGenerating] = useState(false);
  const [code, setCode] = useState<string>("");
  const [createdUser, setCreatedUser] = useState<CrmUser | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [error, setError] = useState("");

  const buildAccessLink = (c: string) => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://crm-volte-web.vercel.app";
    return `${origin}/?codigo=${c}`;
  };

  const generateNewCode = useCallback(
    async (nameOverride?: string, focusOverride?: ProductFocus) => {
      setGenerating(true);
      setError("");
      try {
        const res = await createQuickAccessAccount({
          tenantId,
          customName: nameOverride ?? customName,
          productFocus: focusOverride ?? productFocus,
        });
        setCode(res.code);
        setCreatedUser(res.user);
        const link = buildAccessLink(res.code);
        const dataUrl = await QRCode.toDataURL(link, {
          width: 320,
          margin: 2,
          color: {
            dark: "#263322",
            light: "#FAF8F4",
          },
        });
        setQrDataUrl(dataUrl);
        onCreated();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Erro ao gerar código de acesso.");
      } finally {
        setGenerating(false);
      }
    },
    [customName, onCreated, productFocus, tenantId]
  );

  // Gera automaticamente um código pronto ao abrir o modal
  useEffect(() => {
    generateNewCode("", "ambos");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const accessLink = code ? buildAccessLink(code) : "";

  function handleCopyLink() {
    if (!accessLink) return;
    navigator.clipboard?.writeText(accessLink).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  }

  function handleShareWhatsApp() {
    if (!code || !createdUser) return;
    const text = [
      `*VOLTE. CRM — ACESSO RÁPIDO DO TABLET*`,
      ``,
      `🔑 *Código:* ${code}`,
      `📧 *Conta criada:* ${createdUser.email}`,
      `🚀 *Entrar em 1 toque:* ${accessLink}`,
    ].join("\n");
    openWhatsAppShare(text);
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#2B221A]/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
      <div className="bg-[#FAF8F4] w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-[#2B221A]/15 shadow-volte-lg max-h-[94vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-[#263322] text-[#FAF8F4] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#3B4E32] text-[#EDC36E] flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#EDC36E]">
                Entrada Instantânea no Tablet
              </p>
              <h3 className="text-base font-bold leading-tight">
                QR Code & Código de Acesso Rápido
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center"
            aria-label="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 space-y-5">
          {/* QR + Código Grande */}
          <div className="rounded-3xl bg-white border-2 border-[#3B4E32]/20 p-5 text-center space-y-4 shadow-sm">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code de acesso ${code}`}
                className="w-52 h-52 mx-auto rounded-2xl border border-[#2B221A]/10"
              />
            ) : (
              <div className="w-52 h-52 mx-auto rounded-2xl bg-[#F3EFE6] flex items-center justify-center text-xs text-[#2B221A]/50">
                {generating ? "Gerando QR Code..." : "—"}
              </div>
            )}

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
                Aponte a câmera do tablet ou digite o código:
              </p>
              <div className="mt-1.5 inline-flex items-center gap-2 px-5 py-2 rounded-2xl bg-[#263322] text-[#EDC36E] text-3xl font-mono font-extrabold tracking-[0.28em]">
                {code || "----"}
              </div>
            </div>

            {createdUser && (
              <div className="rounded-xl bg-[#F3EFE6] px-3.5 py-2.5 text-xs text-[#2B221A]/80 space-y-0.5">
                <p>
                  <strong className="text-[#3B4E32]">Conta @usevolte.com.br criada e liberada:</strong>{" "}
                  <span className="font-mono font-bold">{createdUser.email}</span>
                </p>
                <p className="text-[11px] text-[#2B221A]/60">
                  Nome provisório: <strong>{createdUser.full_name}</strong> · Você pode
                  completar CPF, endereço e PIX dela na aba Equipe & PIX quando quiser.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleCopyLink}
                className="h-11 px-3 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#2B221A] text-xs font-bold flex items-center justify-center gap-1.5"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-700" /> Link copiado!
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-[#3B4E32]" /> Copiar Link
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="h-11 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" /> Enviar WhatsApp
              </button>
            </div>
          </div>

          {/* Gerar novo código personalizado para outro tablet */}
          <div className="rounded-2xl bg-[#F3EFE6] border border-[#E5E0D5] p-4 space-y-3">
            <p className="text-xs font-bold text-[#3B4E32] flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#D59A30]" />
              Gerar outro código (personalizar nome/produto):
            </p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Nome (ex: Lucas / Tablet 03)"
                className="h-10 px-3 rounded-xl bg-white border border-[#2B221A]/12 text-xs font-medium"
              />
              <select
                value={productFocus}
                onChange={(e) => setProductFocus(e.target.value as ProductFocus)}
                className="h-10 px-3 rounded-xl bg-white border border-[#2B221A]/12 text-xs font-semibold"
              >
                <option value="ambos">O!Fluxo + Volte!Sempre.</option>
                <option value="ofluxo">Foco O!Fluxo</option>
                <option value="volte_sempre">Foco Volte!Sempre.</option>
              </select>
            </div>

            {error && (
              <p className="text-xs font-semibold text-rose-700">{error}</p>
            )}

            <button
              type="button"
              disabled={generating}
              onClick={() => generateNewCode()}
              className="w-full h-11 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-xs font-bold flex items-center justify-center gap-2 shadow"
            >
              <RefreshCw className={`w-4 h-4 text-[#EDC36E] ${generating ? "animate-spin" : ""}`} />
              {generating ? "Gerando nova conta..." : "Gerar Novo Código / QR para Outro Tablet"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
