"use client";

import React, { useEffect, useState } from "react";
import {
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  Save,
  Send,
  Volume2,
} from "lucide-react";
import { playAlertSound, unlockAudio } from "@/lib/audio";
import {
  DEFAULT_TENANT_ID,
  SOUND_OPTIONS,
  formatDateTimeBR,
  isRecentlyOnline,
} from "@/lib/constants";
import { sendSoundAlert, updateTenantSettings } from "@/lib/data-service";
import { formatDailySummaryForWhatsApp, openWhatsAppShare } from "@/lib/whatsapp";
import type { CrmUser, SoundAlert, SoundType, Tenant, Visit } from "@/types/crm";

interface ManagerCommsTabProps {
  users: CrmUser[];
  visits: Visit[];
  alerts: SoundAlert[];
  tenant: Tenant;
  currentManager: { id: string; full_name: string };
  preselectedRepId?: string | null;
  onClearPreselectedRep?: () => void;
  onRefresh: () => void;
}

const QUICK_ALERT_PRESETS: { title: string; message: string; sound: SoundType }[] = [
  {
    title: "Atenção equipe em campo!",
    message: "Conferir mensagem importante agora no grupo do WhatsApp da Volte.",
    sound: "chime",
  },
  {
    title: "Chamada Urgente da Liderança",
    message: "Por favor, responda o gestor no WhatsApp assim que sair da loja.",
    sound: "urgent",
  },
  {
    title: "Meta / Venda Batida! 🎉",
    message: "Parabéns time Volte! Mais um cliente fechado, vamos pra cima!",
    sound: "celebration",
  },
  {
    title: "Atualize visitas pendentes",
    message: "Lembre de preencher as fachadas capturadas antes de encerrar o expediente.",
    sound: "ping",
  },
];

export function ManagerCommsTab({
  users,
  visits,
  alerts,
  tenant,
  currentManager,
  preselectedRepId,
  onClearPreselectedRep,
  onRefresh,
}: ManagerCommsTabProps) {
  const reps = users.filter((u) => u.role === "rep");
  const userMap = new Map(users.map((u) => [u.id, u]));

  // Alertas sonoros
  const [targetRepId, setTargetRepId] = useState<string>("all");
  const [soundType, setSoundType] = useState<SoundType>("chime");
  const [title, setTitle] = useState("Atenção da Liderança Volte");
  const [message, setMessage] = useState("");
  const [speakTts, setSpeakTts] = useState(true);
  const [sendingAlert, setSendingAlert] = useState(false);
  const [alertSentFeedback, setAlertSentFeedback] = useState(false);

  // WhatsApp Grupo
  const [groupName, setGroupName] = useState(tenant.whatsapp_group_name || "Equipe Comercial Volte.");
  const [groupUrl, setGroupUrl] = useState(tenant.whatsapp_group_url || "");
  const [savingGroup, setSavingGroup] = useState(false);
  const [waMessage, setWaMessage] = useState(() =>
    formatDailySummaryForWhatsApp(visits, users, "all")
  );
  const [copiedWa, setCopiedWa] = useState(false);

  useEffect(() => {
    setGroupName(tenant.whatsapp_group_name || "Equipe Comercial Volte.");
    setGroupUrl(tenant.whatsapp_group_url || "");
  }, [tenant]);

  useEffect(() => {
    if (preselectedRepId) {
      setTargetRepId(preselectedRepId);
      onClearPreselectedRep?.();
    }
  }, [onClearPreselectedRep, preselectedRepId]);

  async function handleSendAlert(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSendingAlert(true);
    try {
      await sendSoundAlert({
        tenant_id: tenant.id || DEFAULT_TENANT_ID,
        target_rep_id: targetRepId === "all" ? null : targetRepId,
        sender_id: currentManager.id,
        sender_name: currentManager.full_name,
        sound_type: soundType,
        title: title.trim(),
        message: message.trim(),
        speak_tts: speakTts,
      });
      setAlertSentFeedback(true);
      setTimeout(() => setAlertSentFeedback(false), 2500);
      onRefresh();
    } finally {
      setSendingAlert(false);
    }
  }

  async function handleSaveGroup(e: React.FormEvent) {
    e.preventDefault();
    setSavingGroup(true);
    try {
      await updateTenantSettings(tenant.id || DEFAULT_TENANT_ID, {
        whatsapp_group_name: groupName.trim(),
        whatsapp_group_url: groupUrl.trim(),
      });
      onRefresh();
    } finally {
      setSavingGroup(false);
    }
  }

  function copyAndOpenGroup() {
    navigator.clipboard?.writeText(waMessage).catch(() => {});
    setCopiedWa(true);
    setTimeout(() => setCopiedWa(false), 2000);
    if (groupUrl.trim()) {
      window.open(groupUrl.trim(), "_blank", "noopener,noreferrer");
    } else {
      openWhatsAppShare(waMessage);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
          Comunicação Instantânea com a Equipe
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-[#2B221A]">
          Alertas Sonoros nos Tablets & Grupo WhatsApp
        </h2>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 items-start">
        {/* COLUNA 1: ALERTAS SONOROS REMOTOS */}
        <section className="rounded-3xl bg-white border border-[#2B221A]/12 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#263322] text-[#EDC36E] flex items-center justify-center">
                <BellRing className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-[#2B221A]">
                  Disparar Alerta Sonoro nos Tablets
                </h3>
                <p className="text-xs text-[#2B221A]/60">
                  Toca imediatamente nos aparelhos conectados em tempo real
                </p>
              </div>
            </div>
          </div>

          {/* Atalhos rápidos */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_ALERT_PRESETS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                onClick={() => {
                  setTitle(preset.title);
                  setMessage(preset.message);
                  setSoundType(preset.sound);
                }}
                className="px-2.5 py-1.5 rounded-lg bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[11px] font-bold text-[#2B221A]"
              >
                {preset.title}
              </button>
            ))}
          </div>

          <form onSubmit={handleSendAlert} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                Enviar para qual aparelho?
              </label>
              <select
                value={targetRepId}
                onChange={(e) => setTargetRepId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm font-semibold"
              >
                <option value="all">
                  📢 TODOS os tablets online ({reps.filter((r) => isRecentlyOnline(r.last_seen_at, r.is_online)).length} online agora)
                </option>
                {reps.map((r) => {
                  const online = isRecentlyOnline(r.last_seen_at, r.is_online);
                  return (
                    <option key={r.id} value={r.id}>
                      {online ? "🟢" : "⚪"} {r.full_name} ({r.email})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold uppercase text-[#2B221A]/65">
                  Tipo de Som
                </label>
                <button
                  type="button"
                  onClick={() => {
                    unlockAudio();
                    playAlertSound(soundType);
                  }}
                  className="text-xs font-bold text-[#3B4E32] flex items-center gap-1 hover:underline"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Ouvir prévia aqui
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SOUND_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSoundType(opt.value)}
                    className={`p-2.5 rounded-xl border text-left transition ${
                      soundType === opt.value
                        ? "bg-[#EEF3EA] border-[#3B4E32] text-[#2B221A]"
                        : "bg-[#FAF8F4] border-[#2B221A]/10 text-[#2B221A]/75"
                    }`}
                  >
                    <div className="font-bold text-xs">{opt.label}</div>
                    <div className="text-[10px] opacity-70 mt-0.5">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                Título do Alerta *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                Mensagem exibida (e falada) no tablet
              </label>
              <textarea
                rows={2}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ex: Reunião rápida de 5 min no grupo do WhatsApp agora!"
                className="w-full p-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-sm"
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-semibold text-[#2B221A] cursor-pointer">
              <input
                type="checkbox"
                checked={speakTts}
                onChange={(e) => setSpeakTts(e.target.checked)}
                className="w-4 h-4 accent-[#3B4E32]"
              />
              Ler mensagem em voz alta no tablet (voz em Português)
            </label>

            <button
              type="submit"
              disabled={sendingAlert}
              className="w-full h-12 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] font-bold text-sm flex items-center justify-center gap-2 shadow-md transition"
            >
              <BellRing className="w-4 h-4 text-[#EDC36E]" />
              {sendingAlert
                ? "Disparando alerta..."
                : alertSentFeedback
                ? "Alerta enviado aos tablets! ✅"
                : "Tocar Alerta nos Tablets Agora"}
            </button>
          </form>

          {/* Histórico de alertas enviados */}
          {alerts.length > 0 && (
            <div className="pt-3 border-t border-[#2B221A]/10 space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2B221A]/55">
                Últimos alertas disparados
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {alerts.slice(0, 8).map((a) => {
                  const targetName = a.target_rep_id
                    ? userMap.get(a.target_rep_id)?.full_name || "Representante"
                    : "Todos os tablets";
                  const ackCount = Array.isArray(a.acknowledged_by)
                    ? a.acknowledged_by.length
                    : 0;

                  return (
                    <div
                      key={a.id}
                      className="rounded-xl bg-[#FAF8F4] border border-[#2B221A]/8 p-2.5 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#2B221A] truncate">{a.title}</p>
                        <p className="text-[11px] text-[#2B221A]/60 truncate">
                          Para: {targetName} · {formatDateTimeBR(a.created_at)}
                        </p>
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-[11px] font-bold flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="w-3 h-3" /> {ackCount} ciente(s)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* COLUNA 2: ENVIO RÁPIDO PARA GRUPO DO WHATSAPP */}
        <section className="rounded-3xl bg-white border border-[#2B221A]/12 p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#2B221A]">
                Envio Rápido para Grupo do WhatsApp
              </h3>
              <p className="text-xs text-[#2B221A]/60">
                Gere resumos automáticos e envie para o grupo comercial em 1 clique
              </p>
            </div>
          </div>

          {/* Configuração do link do grupo */}
          <form
            onSubmit={handleSaveGroup}
            className="rounded-2xl bg-[#FAF8F4] border border-[#2B221A]/10 p-3.5 space-y-2.5"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#3B4E32]">
              Link do Grupo WhatsApp da Volte
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                placeholder="Nome do grupo"
                className="h-10 px-3 rounded-xl bg-white border border-[#2B221A]/12 text-xs font-semibold"
              />
              <input
                type="url"
                value={groupUrl}
                onChange={(e) => setGroupUrl(e.target.value)}
                placeholder="https://chat.whatsapp.com/..."
                className="h-10 px-3 rounded-xl bg-white border border-[#2B221A]/12 text-xs"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingGroup}
                className="h-9 px-3.5 rounded-xl bg-[#3B4E32] text-[#FAF8F4] text-xs font-bold flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5 text-[#EDC36E]" />
                {savingGroup ? "Salvando..." : "Salvar Link do Grupo"}
              </button>
            </div>
          </form>

          {/* Geradores de mensagem */}
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase text-[#2B221A]/65">
              Modelos prontos com dados em tempo real:
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  setWaMessage(formatDailySummaryForWhatsApp(visits, users, "all"))
                }
                className="px-3 py-1.5 rounded-xl bg-[#3B4E32] text-[#FAF8F4] text-xs font-bold"
              >
                Resumo Geral de Hoje
              </button>
              <button
                type="button"
                onClick={() =>
                  setWaMessage(formatDailySummaryForWhatsApp(visits, users, "ofluxo"))
                }
                className="px-3 py-1.5 rounded-xl bg-[#263322] text-[#FAF8F4] text-xs font-bold"
              >
                Resumo O!Fluxo
              </button>
              <button
                type="button"
                onClick={() =>
                  setWaMessage(
                    formatDailySummaryForWhatsApp(visits, users, "volte_sempre")
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-[#FFF3CE] text-[#8C5A00] border border-[#EBC463] text-xs font-bold"
              >
                Resumo Volte!Sempre.
              </button>
            </div>
          </div>

          <textarea
            rows={9}
            value={waMessage}
            onChange={(e) => setWaMessage(e.target.value)}
            className="w-full p-3.5 rounded-2xl bg-[#FAF8F4] border border-[#2B221A]/15 text-xs font-mono leading-relaxed text-[#2B221A]"
          />

          <div className="grid sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => openWhatsAppShare(waMessage)}
              className="h-12 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm"
            >
              <Send className="w-4 h-4" />
              Enviar no WhatsApp (Escolher Grupo)
            </button>

            <button
              type="button"
              onClick={copyAndOpenGroup}
              className="h-12 px-4 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#2B221A] text-xs font-bold flex items-center justify-center gap-2 border border-[#2B221A]/12"
            >
              {copiedWa ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700" /> Copiado! Abrindo...
                </>
              ) : (
                <>
                  {groupUrl ? (
                    <ExternalLink className="w-4 h-4 text-[#3B4E32]" />
                  ) : (
                    <Copy className="w-4 h-4 text-[#3B4E32]" />
                  )}
                  {groupUrl ? `Copiar & Abrir ${groupName}` : "Copiar Texto Formatado"}
                </>
              )}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
