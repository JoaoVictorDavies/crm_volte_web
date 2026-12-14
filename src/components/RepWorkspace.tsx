"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BellRing,
  CalendarClock,
  Camera,
  CheckCircle2,
  ClipboardList,
  Clock,
  Edit3,
  ExternalLink,
  ImagePlus,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  RefreshCw,
  Search,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  OFluxoMark,
  ProductBadge,
  VolteMark,
  VolteSempreMark,
} from "@/components/BrandMarks";
import { VisitFormModal } from "@/components/VisitFormModal";
import { playAlertSound, unlockAudio } from "@/lib/audio";
import {
  ATTENDED_BY_OPTIONS,
  VISIT_STATUSES,
  formatDateTimeBR,
} from "@/lib/constants";
import {
  acknowledgeSoundAlert,
  createFacadeVisit,
  fetchVisits,
  sendRepHeartbeat,
  subscribeRealtime,
  uploadFacadePhoto,
} from "@/lib/data-service";
import { buildGoogleMapsUrl, captureCurrentLocation, type GeoResult } from "@/lib/geo";
import type { ProductCode, SafeRepSession, SoundAlert, Visit } from "@/types/crm";

interface RepWorkspaceProps {
  session: SafeRepSession;
  onLogout: () => void;
}

type RepTab = "capture" | "visits" | "agenda";

export function RepWorkspace({ session, onLogout }: RepWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<RepTab>("capture");
  const [selectedProduct, setSelectedProduct] = useState<ProductCode>(
    session.product_focus === "volte_sempre" ? "volte_sempre" : "ofluxo"
  );
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loadingVisits, setLoadingVisits] = useState(true);

  // GPS ao vivo
  const [geo, setGeo] = useState<GeoResult | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState("");

  // Captura da fachada
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingFacade, setUploadingFacade] = useState(false);
  const [justCapturedVisit, setJustCapturedVisit] = useState<Visit | null>(null);
  const [captureError, setCaptureError] = useState("");

  // Modal de preenchimento/edição
  const [editingVisit, setEditingVisit] = useState<Visit | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Filtros da aba Minhas Visitas
  const [productFilter, setProductFilter] = useState<"all" | ProductCode>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Som & Alertas remotos do Manager
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [activeAlert, setActiveAlert] = useState<SoundAlert | null>(null);
  const seenAlertIdsRef = useRef<Set<string>>(new Set());

  const loadVisits = useCallback(async () => {
    try {
      const data = await fetchVisits({
        tenantId: session.tenant_id,
        repId: session.id,
      });
      setVisits(data);
    } catch {
      // ignore transient error
    } finally {
      setLoadingVisits(false);
    }
  }, [session.id, session.tenant_id]);

  const refreshLocation = useCallback(async () => {
    setGeoLoading(true);
    setGeoError("");
    try {
      const result = await captureCurrentLocation();
      setGeo(result);
      return result;
    } catch (err) {
      setGeoError(err instanceof Error ? err.message : "Erro ao capturar GPS.");
      return null;
    } finally {
      setGeoLoading(false);
    }
  }, []);

  // Carrega visitas e GPS inicial
  useEffect(() => {
    loadVisits();
    refreshLocation();
  }, [loadVisits, refreshLocation]);

  // Desbloqueio de áudio no primeiro toque do tablet
  useEffect(() => {
    const handleFirstInteraction = () => {
      if (unlockAudio()) {
        setAudioUnlocked(true);
      }
    };
    window.addEventListener("pointerdown", handleFirstInteraction, { once: true });
    return () => window.removeEventListener("pointerdown", handleFirstInteraction);
  }, []);

  // Heartbeat de presença em tempo real (a cada 20s)
  useEffect(() => {
    const sendBeat = () => {
      const deviceInfo =
        typeof navigator !== "undefined"
          ? /iPad|Tablet|Android/i.test(navigator.userAgent)
            ? "Tablet / Mobile"
            : "Navegador Web"
          : "Tablet";

      sendRepHeartbeat(session.id, {
        is_online: true,
        current_lat: geo?.latitude ?? undefined,
        current_lng: geo?.longitude ?? undefined,
        current_address: geo?.address || undefined,
        current_product: selectedProduct,
        device_info: deviceInfo,
      }).catch(() => {});
    };

    sendBeat();
    const timer = setInterval(sendBeat, 20000);

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        sendBeat();
        loadVisits();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [geo, loadVisits, selectedProduct, session.id]);

  // Realtime: atualizações de visitas + alertas sonoros do Manager
  useEffect(() => {
    const unsubscribe = subscribeRealtime(session.tenant_id, {
      onVisitsChange: () => {
        loadVisits();
      },
      onNewSoundAlert: (alert) => {
        if (seenAlertIdsRef.current.has(alert.id)) return;
        if (alert.target_rep_id && alert.target_rep_id !== session.id) return;
        seenAlertIdsRef.current.add(alert.id);
        setActiveAlert(alert);
        const spoken = alert.speak_tts
          ? `${alert.title}. ${alert.message || ""}`.trim()
          : undefined;
        playAlertSound(alert.sound_type, spoken);
      },
    });
    return unsubscribe;
  }, [loadVisits, session.id, session.tenant_id]);

  async function handleConfirmAlert() {
    if (!activeAlert) return;
    const alertId = activeAlert.id;
    setActiveAlert(null);
    await acknowledgeSoundAlert(alertId, session.id).catch(() => {});
  }

  async function handleFacadeFile(file: File | null) {
    if (!file) return;
    unlockAudio();
    setAudioUnlocked(true);
    setUploadingFacade(true);
    setCaptureError("");

    try {
      // Garante GPS fresco se ainda não tiver
      let currentGeo = geo;
      if (!currentGeo) {
        currentGeo = await refreshLocation();
      }

      const photoUrl = await uploadFacadePhoto(file, session.tenant_id, session.id);
      const created = await createFacadeVisit({
        tenant_id: session.tenant_id,
        rep_id: session.id,
        product: selectedProduct,
        facade_photo_url: photoUrl,
        latitude: currentGeo?.latitude ?? null,
        longitude: currentGeo?.longitude ?? null,
        address: currentGeo?.address || "",
        neighborhood: currentGeo?.neighborhood || "",
        city: currentGeo?.city || session.city || "",
      });

      setVisits((prev) => [created, ...prev]);
      setJustCapturedVisit(created);
    } catch (err) {
      setCaptureError(
        err instanceof Error ? err.message : "Erro ao salvar foto da fachada."
      );
    } finally {
      setUploadingFacade(false);
      if (cameraInputRef.current) cameraInputRef.current.value = "";
      if (galleryInputRef.current) galleryInputRef.current.value = "";
    }
  }

  async function handleStartWithoutPhoto() {
    setUploadingFacade(true);
    setCaptureError("");
    try {
      let currentGeo = geo;
      if (!currentGeo) {
        currentGeo = await refreshLocation();
      }
      const created = await createFacadeVisit({
        tenant_id: session.tenant_id,
        rep_id: session.id,
        product: selectedProduct,
        facade_photo_url: null,
        latitude: currentGeo?.latitude ?? null,
        longitude: currentGeo?.longitude ?? null,
        address: currentGeo?.address || "",
        neighborhood: currentGeo?.neighborhood || "",
        city: currentGeo?.city || session.city || "",
      });
      setVisits((prev) => [created, ...prev]);
      setEditingVisit(created);
    } catch (err) {
      setCaptureError(err instanceof Error ? err.message : "Erro ao iniciar visita.");
    } finally {
      setUploadingFacade(false);
    }
  }

  async function handleSafeLogout() {
    await sendRepHeartbeat(session.id, { is_online: false }).catch(() => {});
    onLogout();
  }

  const pendingFacadeVisits = useMemo(
    () => visits.filter((v) => v.workflow_stage === "facade_captured"),
    [visits]
  );

  const todayVisitsCount = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return visits.filter((v) => v.created_at.slice(0, 10) === today).length;
  }, [visits]);

  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (productFilter !== "all" && v.product !== productFilter) return false;
      if (statusFilter !== "all" && v.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${v.store_name} ${v.address} ${v.contact_name} ${v.contact_phone} ${v.observations}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [productFilter, searchQuery, statusFilter, visits]);

  const agendaItems = useMemo(() => {
    const scheduled = visits
      .filter((v) => v.return_date || v.technical_visit_date || v.status === "dono_ausente")
      .sort((a, b) => {
        const da = a.technical_visit_date || a.return_date;
        const db = b.technical_visit_date || b.return_date;
        if (da && db) return new Date(da).getTime() - new Date(db).getTime();
        if (da) return -1;
        if (db) return 1;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
    return scheduled;
  }, [visits]);

  return (
    <div className="min-h-[100dvh] bg-[#FAF8F4] flex flex-col pb-24 md:pb-10">
      {/* OVERLAY DE ALERTA SONORO DO MANAGER */}
      {activeAlert && (
        <div className="fixed inset-0 z-[60] bg-[#2B221A]/80 backdrop-blur-md flex items-center justify-center p-5">
          <div className="w-full max-w-md rounded-3xl bg-[#FAF8F4] border-4 border-[#D59A30] p-6 text-center shadow-volte-lg alert-pulse-ring space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#3B4E32] text-[#EDC36E] flex items-center justify-center mx-auto">
              <BellRing className="w-8 h-8 animate-bounce" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#3B4E32]">
                Alerta da Liderança · {activeAlert.sender_name}
              </p>
              <h3 className="text-2xl font-bold tracking-tight text-[#2B221A] mt-1">
                {activeAlert.title}
              </h3>
              {activeAlert.message && (
                <p className="text-base text-[#2B221A]/80 mt-2 leading-relaxed">
                  {activeAlert.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleConfirmAlert}
              className="w-full h-14 rounded-2xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] font-bold text-base flex items-center justify-center gap-2 shadow-md"
            >
              <CheckCircle2 className="w-5 h-5 text-[#EDC36E]" />
              Entendido!
            </button>
          </div>
        </div>
      )}

      {/* TOPBAR VOLTE */}
      <header className="sticky top-0 z-30 pt-safe bg-[#FAF8F4]/95 backdrop-blur-md border-b border-[#2B221A]/10">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <VolteMark className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold tracking-tight text-[#2B221A] truncate text-sm sm:text-base">
                  {session.full_name}
                </span>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              </div>
              <p className="text-[11px] text-[#2B221A]/55 truncate">
                {todayVisitsCount} visita(s) hoje · {session.email}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                unlockAudio();
                setAudioUnlocked(true);
                playAlertSound("chime");
              }}
              title="Testar e manter alertas sonoros ativos"
              className={`h-10 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                audioUnlocked
                  ? "bg-[#E8EFE2] text-[#3B4E32] border-[#3B4E32]/20"
                  : "bg-[#FDF3DF] text-[#9A6708] border-[#D59A30]/40"
              }`}
            >
              {audioUnlocked ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">
                {audioUnlocked ? "Som Ativo" : "Ativar Som"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleSafeLogout}
              className="h-10 px-3 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-xs font-bold text-[#2B221A] flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>

        {/* Desktop Tabs */}
        <div className="hidden md:block border-t border-[#2B221A]/8 bg-white">
          <div className="max-w-4xl mx-auto px-4 flex gap-2 py-2">
            <button
              type="button"
              onClick={() => setActiveTab("capture")}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                activeTab === "capture"
                  ? "bg-[#3B4E32] text-[#FAF8F4]"
                  : "text-[#2B221A]/70 hover:bg-[#F3EFE6]"
              }`}
            >
              <Camera className="w-4 h-4" />
              Nova Visita (Fachada)
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("visits")}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                activeTab === "visits"
                  ? "bg-[#3B4E32] text-[#FAF8F4]"
                  : "text-[#2B221A]/70 hover:bg-[#F3EFE6]"
              }`}
            >
              <ClipboardList className="w-4 h-4" />
              Minhas Visitas ({visits.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("agenda")}
              className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition ${
                activeTab === "agenda"
                  ? "bg-[#3B4E32] text-[#FAF8F4]"
                  : "text-[#2B221A]/70 hover:bg-[#F3EFE6]"
              }`}
            >
              <CalendarClock className="w-4 h-4" />
              Agenda & Rotas ({agendaItems.length})
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-4xl w-full mx-auto px-4 py-5 space-y-5 flex-1">
        {/* BANNER PERSISTENTE: FACHADAS AGUARDANDO PREENCHIMENTO APÓS SAIR DA LOJA */}
        {pendingFacadeVisits.length > 0 && (
          <section className="rounded-3xl bg-[#263322] text-[#FAF8F4] p-4 sm:p-5 border-2 border-[#D59A30] shadow-volte space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-[#EDC36E] animate-ping" />
                <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#EDC36E]">
                  Voltou da loja? Preencha os dados ({pendingFacadeVisits.length})
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {pendingFacadeVisits.map((pv) => (
                <div
                  key={pv.id}
                  className="rounded-2xl bg-white/10 backdrop-blur-sm p-3 flex items-center gap-3.5 border border-white/15"
                >
                  {pv.facade_photo_url ? (
                    <img
                      src={pv.facade_photo_url}
                      alt="Fachada pendente"
                      className="w-16 h-16 rounded-xl object-cover shrink-0 border border-white/20"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                      <Camera className="w-6 h-6 text-[#EDC36E]" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <ProductBadge product={pv.product} size="xs" />
                      <span className="text-xs text-[#FAF8F4]/70">
                        {formatDateTimeBR(pv.created_at)}
                      </span>
                    </div>
                    <p className="text-sm font-semibold truncate mt-1">
                      {pv.address || "Localização salva via GPS"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setJustCapturedVisit(null);
                      setEditingVisit(pv);
                    }}
                    className="h-12 px-4 rounded-xl bg-[#D59A30] hover:bg-[#EDC36E] text-[#2B221A] font-extrabold text-xs sm:text-sm shrink-0 shadow transition"
                  >
                    Preencher →
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* TAB 1: CAPTURA DE FACHADA */}
        {activeTab === "capture" && (
          <div className="space-y-5">
            {justCapturedVisit ? (
              <div className="rounded-3xl bg-white border-2 border-[#3B4E32] p-6 text-center space-y-5 shadow-volte">
                <div className="w-14 h-14 rounded-2xl bg-[#E8EFE2] text-[#3B4E32] flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div>
                  <span className="text-xs font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
                    Foto e GPS salvos online!
                  </span>
                  <h2 className="text-2xl font-bold tracking-tight text-[#2B221A] mt-1">
                    Pode entrar no estabelecimento.
                  </h2>
                  <p className="text-sm text-[#2B221A]/70 mt-1.5 max-w-md mx-auto">
                    Você já pode sair do CRM ou bloquear o tablet. Quando terminar a
                    conversa e sair da loja, volte aqui e toque em{" "}
                    <strong>Preencher Dados</strong>.
                  </p>
                </div>

                {justCapturedVisit.facade_photo_url && (
                  <img
                    src={justCapturedVisit.facade_photo_url}
                    alt="Fachada capturada"
                    className="w-full max-w-sm h-52 object-cover rounded-2xl mx-auto border border-[#2B221A]/12"
                  />
                )}

                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      const v = justCapturedVisit;
                      setJustCapturedVisit(null);
                      setEditingVisit(v);
                    }}
                    className="h-14 px-6 rounded-2xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] font-bold text-base shadow-md"
                  >
                    Já saí · Preencher Dados Agora
                  </button>
                  <button
                    type="button"
                    onClick={() => setJustCapturedVisit(null)}
                    className="h-14 px-6 rounded-2xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#2B221A] font-bold text-base"
                  >
                    Vou entrar agora (voltar depois)
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Passo 1: Escolher Produto */}
                <section className="rounded-3xl bg-white border border-[#2B221A]/10 p-5 shadow-sm space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
                        Passo 1 · Qual produto você vai apresentar?
                      </p>
                      <h2 className="text-lg font-bold tracking-tight text-[#2B221A]">
                        Selecione a linha Volte desta visita
                      </h2>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <button
                      type="button"
                      onClick={() => setSelectedProduct("ofluxo")}
                      className={`p-4 rounded-2xl border-2 text-left flex items-center gap-4 transition ${
                        selectedProduct === "ofluxo"
                          ? "bg-[#263322] text-[#FAF8F4] border-[#3B4E32] shadow-volte"
                          : "bg-[#FAF8F4] text-[#2B221A] border-[#2B221A]/12 hover:border-[#3B4E32]/40"
                      }`}
                    >
                      <OFluxoMark className="w-12 h-12 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-lg font-bold tracking-tight">O!Fluxo</div>
                        <p
                          className={`text-xs mt-0.5 ${
                            selectedProduct === "ofluxo"
                              ? "text-[#FAF8F4]/75"
                              : "text-[#2B221A]/60"
                          }`}
                        >
                          Restaurantes, bares, lanchonetes, cafés e delivery
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedProduct("volte_sempre")}
                      className={`p-4 rounded-2xl border-2 text-left flex items-center gap-4 transition ${
                        selectedProduct === "volte_sempre"
                          ? "bg-[#FFF6DB] text-[#2B221A] border-[#D59A30] shadow-volte"
                          : "bg-[#FAF8F4] text-[#2B221A] border-[#2B221A]/12 hover:border-[#D59A30]/50"
                      }`}
                    >
                      <VolteSempreMark className="w-12 h-12 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-lg font-bold tracking-tight">Volte!Sempre.</div>
                        <p className="text-xs text-[#2B221A]/65 mt-0.5">
                          Varejo, perfumarias, pet shops, mercearias e lojas
                        </p>
                      </div>
                    </button>
                  </div>
                </section>

                {/* Passo 2: Localização Automática */}
                <section className="rounded-3xl bg-white border border-[#2B221A]/10 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-[#F3EFE6] text-[#3B4E32] flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5 text-[#D59A30]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
                        Passo 2 · Localização GPS Automática
                      </p>
                      {geoLoading ? (
                        <p className="text-sm font-semibold text-[#2B221A]/70 mt-0.5">
                          Buscando endereço atual pelo GPS...
                        </p>
                      ) : geo ? (
                        <>
                          <p className="text-sm font-bold text-[#2B221A] mt-0.5 break-words">
                            {geo.address}
                          </p>
                          <p className="text-xs text-[#2B221A]/55">
                            {geo.city} ({geo.latitude.toFixed(5)}, {geo.longitude.toFixed(5)})
                          </p>
                        </>
                      ) : (
                        <p className="text-sm text-amber-800 font-medium mt-0.5">
                          {geoError || "GPS aguardando permissão."}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={geoLoading}
                    onClick={refreshLocation}
                    className="h-11 px-4 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-xs font-bold text-[#3B4E32] flex items-center justify-center gap-2 shrink-0"
                  >
                    <RefreshCw className={`w-4 h-4 ${geoLoading ? "animate-spin" : ""}`} />
                    Atualizar GPS
                  </button>
                </section>

                {/* Passo 3: Botão Gigante Foto da Fachada */}
                <section className="rounded-3xl bg-[#F3EFE6] border-2 border-dashed border-[#3B4E32]/30 p-6 sm:p-8 text-center space-y-4">
                  <input
                    ref={cameraInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => handleFacadeFile(e.target.files?.[0] || null)}
                  />
                  <input
                    ref={galleryInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFacadeFile(e.target.files?.[0] || null)}
                  />

                  <div className="max-w-md mx-auto space-y-2">
                    <span className="inline-block px-3 py-1 rounded-full bg-white text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32] border border-[#2B221A]/10">
                      Passo 3 · Antes de entrar na loja
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.04em] text-[#2B221A]">
                      Tire a foto da fachada
                    </h2>
                    <p className="text-sm text-[#2B221A]/70">
                      A foto + GPS são salvos na hora no banco online. Entre, apresente o{" "}
                      <strong>
                        {selectedProduct === "ofluxo" ? "O!Fluxo" : "Volte!Sempre."}
                      </strong>{" "}
                      e preencha os dados ao sair.
                    </p>
                  </div>

                  {captureError && (
                    <div className="max-w-md mx-auto rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-800 font-semibold">
                      {captureError}
                    </div>
                  )}

                  <div className="flex flex-col items-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={uploadingFacade}
                      onClick={() => cameraInputRef.current?.click()}
                      className="w-full max-w-md h-20 rounded-2xl bg-[#3B4E32] hover:bg-[#2A3824] active:scale-[0.98] text-[#FAF8F4] font-bold text-lg flex items-center justify-center gap-3 shadow-volte-lg transition disabled:opacity-60"
                    >
                      <Camera className="w-7 h-7 text-[#EDC36E]" />
                      {uploadingFacade
                        ? "Salvando fachada e GPS online..."
                        : "TIRAR FOTO DA FACHADA"}
                    </button>

                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        disabled={uploadingFacade}
                        onClick={() => galleryInputRef.current?.click()}
                        className="h-11 px-4 rounded-xl bg-white hover:bg-[#FAF8F4] border border-[#2B221A]/15 text-xs font-bold text-[#2B221A] flex items-center gap-2"
                      >
                        <ImagePlus className="w-4 h-4 text-[#3B4E32]" />
                        Escolher foto da galeria
                      </button>

                      <button
                        type="button"
                        disabled={uploadingFacade}
                        onClick={handleStartWithoutPhoto}
                        className="h-11 px-4 rounded-xl bg-transparent hover:bg-white/70 border border-[#2B221A]/15 text-xs font-semibold text-[#2B221A]/75"
                      >
                        Cadastrar visita sem foto
                      </button>
                    </div>
                  </div>
                </section>
              </>
            )}
          </div>
        )}

        {/* TAB 2: MINHAS VISITAS */}
        {activeTab === "visits" && (
          <div className="space-y-4">
            {/* Filtros */}
            <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#2B221A]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar loja, contato, endereço ou observação..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/12 text-sm focus:outline-none focus:border-[#3B4E32]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(["all", "ofluxo", "volte_sempre"] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setProductFilter(p)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition ${
                      productFilter === p
                        ? "bg-[#3B4E32] text-[#FAF8F4] border-[#3B4E32]"
                        : "bg-[#FAF8F4] text-[#2B221A]/75 border-[#2B221A]/12"
                    }`}
                  >
                    {p === "all" ? "Todos Produtos" : p === "ofluxo" ? "O!Fluxo" : "Volte!Sempre."}
                  </button>
                ))}

                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="ml-auto h-9 px-3 rounded-xl bg-[#FAF8F4] border border-[#2B221A]/15 text-xs font-semibold text-[#2B221A]"
                >
                  <option value="all">Todos os status</option>
                  {Object.values(VISIT_STATUSES).map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Lista */}
            {loadingVisits ? (
              <div className="text-center py-12 text-sm text-[#2B221A]/60">
                Carregando suas visitas...
              </div>
            ) : filteredVisits.length === 0 ? (
              <div className="rounded-3xl bg-white border border-[#2B221A]/10 p-10 text-center space-y-2">
                <p className="font-bold text-[#2B221A]">Nenhuma visita encontrada</p>
                <p className="text-sm text-[#2B221A]/60">
                  Tire a foto da fachada na aba Nova Visita para registrar sua primeira
                  prospecção.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredVisits.map((v) => {
                  const st = VISIT_STATUSES[v.status];
                  const mapsUrl = buildGoogleMapsUrl(v.latitude, v.longitude, v.address);
                  const attendedLabel = ATTENDED_BY_OPTIONS.find(
                    (o) => o.value === v.attended_by
                  )?.label;
                  const cleanPhone = (v.contact_phone || "").replace(/\D/g, "");

                  return (
                    <article
                      key={v.id}
                      className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 shadow-sm space-y-3"
                    >
                      <div className="flex gap-3.5">
                        {v.facade_photo_url ? (
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(v.facade_photo_url)}
                            className="shrink-0"
                          >
                            <img
                              src={v.facade_photo_url}
                              alt={v.store_name || "Fachada"}
                              className="w-20 h-20 rounded-xl object-cover border border-[#2B221A]/10"
                            />
                          </button>
                        ) : (
                          <div className="w-20 h-20 rounded-xl bg-[#F3EFE6] flex items-center justify-center shrink-0 text-[#2B221A]/35">
                            <Camera className="w-6 h-6" />
                          </div>
                        )}

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <ProductBadge product={v.product} size="xs" />
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${st.badgeClass}`}
                            >
                              {st.shortLabel}
                            </span>
                            <span className="text-[11px] text-[#2B221A]/50 ml-auto">
                              {formatDateTimeBR(v.created_at)}
                            </span>
                          </div>

                          <h3 className="font-bold text-base text-[#2B221A] truncate">
                            {v.store_name || "Fachada aguardando preenchimento"}
                          </h3>

                          {v.address && (
                            <p className="text-xs text-[#2B221A]/65 flex items-center gap-1 truncate">
                              <MapPin className="w-3.5 h-3.5 text-[#D59A30] shrink-0" />
                              <span className="truncate">{v.address}</span>
                            </p>
                          )}

                          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#2B221A]/75">
                            {(v.contact_name || v.contact_phone) && (
                              <span>
                                <strong>Contato:</strong> {v.contact_name || "—"}{" "}
                                {v.contact_phone ? `(${v.contact_phone})` : ""}
                              </span>
                            )}
                            {attendedLabel && (
                              <span>
                                <strong>Atendeu:</strong> {attendedLabel}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {(v.return_date || v.owner_usual_days || v.observations) && (
                        <div className="rounded-xl bg-[#FAF8F4] px-3 py-2 text-xs text-[#2B221A]/80 space-y-1 border border-[#2B221A]/8">
                          {v.return_date && (
                            <p className="font-semibold text-[#3B4E32]">
                              📅 Agenda: {formatDateTimeBR(v.return_date)}
                              {v.status === "visita_tecnica" && v.monthly_fee_paid
                                ? " · Mensalidade PAGA ✅"
                                : ""}
                            </p>
                          )}
                          {v.owner_usual_days && (
                            <p className="font-semibold text-orange-800">
                              🕒 Dono costuma estar: {v.owner_usual_days}
                            </p>
                          )}
                          {v.observations && <p>{v.observations}</p>}
                        </div>
                      )}

                      {/* Ações rápidas */}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="h-10 px-3.5 rounded-xl bg-[#E8EFE2] hover:bg-[#DCE7D3] text-[#3B4E32] text-xs font-bold flex items-center gap-1.5"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          Abrir no Google Maps
                        </a>

                        {cleanPhone && (
                          <>
                            <a
                              href={`https://wa.me/${
                                cleanPhone.length <= 11 ? `55${cleanPhone}` : cleanPhone
                              }`}
                              target="_blank"
                              rel="noreferrer"
                              className="h-10 px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                            <a
                              href={`tel:${cleanPhone}`}
                              className="h-10 px-3 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#2B221A] text-xs font-bold flex items-center gap-1.5"
                            >
                              <Phone className="w-3.5 h-3.5" />
                              Ligar
                            </a>
                          </>
                        )}

                        <button
                          type="button"
                          onClick={() => setEditingVisit(v)}
                          className="h-10 px-3.5 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-xs font-bold flex items-center gap-1.5 ml-auto"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          {v.workflow_stage === "facade_captured" ? "Preencher" : "Editar"}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: AGENDA & ROTAS NO GOOGLE MAPS */}
        {activeTab === "agenda" && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#263322] text-[#FAF8F4] p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#EDC36E]">
                  Agenda de Retornos & Google Maps
                </p>
                <h2 className="text-xl font-bold tracking-tight mt-0.5">
                  Lojas para retornar e visitas agendadas
                </h2>
                <p className="text-xs text-[#FAF8F4]/70 mt-1">
                  Toque em <strong>Traçar Rota no Maps</strong> para ir direto até a loja.
                </p>
              </div>
              <Navigation className="w-8 h-8 text-[#EDC36E] shrink-0" />
            </div>

            {agendaItems.length === 0 ? (
              <div className="rounded-3xl bg-white border border-[#2B221A]/10 p-10 text-center space-y-2">
                <p className="font-bold text-[#2B221A]">Agenda livre por enquanto</p>
                <p className="text-sm text-[#2B221A]/60">
                  Quando você marcar &ldquo;Voltar depois&rdquo;, &ldquo;Voltar tal dia&rdquo;,
                  &ldquo;Dono ausente&rdquo; ou &ldquo;Visita técnica&rdquo;, os retornos
                  aparecerão aqui ordenados.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {agendaItems.map((v) => {
                  const st = VISIT_STATUSES[v.status];
                  const targetDate = v.technical_visit_date || v.return_date;
                  const mapsUrl = buildGoogleMapsUrl(v.latitude, v.longitude, v.address);

                  return (
                    <div
                      key={v.id}
                      className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 shadow-sm flex flex-col sm:flex-row gap-4 justify-between"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <ProductBadge product={v.product} size="xs" />
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${st.badgeClass}`}
                          >
                            {st.label}
                          </span>
                        </div>

                        <h3 className="font-bold text-base text-[#2B221A]">
                          {v.store_name || "Estabelecimento"}
                        </h3>

                        {targetDate && (
                          <p className="text-sm font-bold text-[#3B4E32] flex items-center gap-1.5">
                            <Clock className="w-4 h-4 text-[#D59A30]" />
                            {formatDateTimeBR(targetDate)}
                          </p>
                        )}

                        {v.owner_usual_days && (
                          <p className="text-xs font-semibold text-orange-800">
                            Dono costuma estar: {v.owner_usual_days}
                          </p>
                        )}

                        {v.address && (
                          <p className="text-xs text-[#2B221A]/65 flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#D59A30] shrink-0" />
                            <span>{v.address}</span>
                          </p>
                        )}

                        {(v.contact_name || v.contact_phone) && (
                          <p className="text-xs text-[#2B221A]/75">
                            Contato: <strong>{v.contact_name || "—"}</strong>{" "}
                            {v.contact_phone}
                          </p>
                        )}
                      </div>

                      <div className="flex sm:flex-col gap-2 shrink-0 justify-end">
                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="h-12 px-4 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-xs font-bold flex items-center justify-center gap-2 flex-1 sm:flex-none shadow"
                        >
                          <Navigation className="w-4 h-4 text-[#EDC36E]" />
                          Traçar Rota no Maps
                          <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                        </a>

                        <button
                          type="button"
                          onClick={() => setEditingVisit(v)}
                          className="h-11 px-4 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#2B221A] text-xs font-bold"
                        >
                          Atualizar Status
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      {/* BOTTOM NAVIGATION FIXA PARA TABLET / MOBILE */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#2B221A]/12 px-3 pt-2 pb-safe">
        <div className="grid grid-cols-3 gap-2 max-w-lg mx-auto">
          <button
            type="button"
            onClick={() => setActiveTab("capture")}
            className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
              activeTab === "capture"
                ? "bg-[#3B4E32] text-[#FAF8F4]"
                : "text-[#2B221A]/65"
            }`}
          >
            <Camera className="w-5 h-5" />
            Fachada
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("visits")}
            className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition relative ${
              activeTab === "visits"
                ? "bg-[#3B4E32] text-[#FAF8F4]"
                : "text-[#2B221A]/65"
            }`}
          >
            <ClipboardList className="w-5 h-5" />
            Visitas ({visits.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("agenda")}
            className={`h-14 rounded-2xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold transition ${
              activeTab === "agenda"
                ? "bg-[#3B4E32] text-[#FAF8F4]"
                : "text-[#2B221A]/65"
            }`}
          >
            <CalendarClock className="w-5 h-5" />
            Agenda ({agendaItems.length})
          </button>
        </div>
      </nav>

      {/* MODAL PREENCHIMENTO / EDIÇÃO DA VISITA */}
      {editingVisit && (
        <VisitFormModal
          visit={editingVisit}
          onClose={() => setEditingVisit(null)}
          onSaved={(updated) => {
            setVisits((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
            setEditingVisit(null);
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
