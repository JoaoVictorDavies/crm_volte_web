"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Edit3,
  FileText,
  KeyRound,
  Lock,
  MapPin,
  Plus,
  QrCode,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  Wallet,
  X,
} from "lucide-react";
import {
  ALLOWED_REP_DOMAIN,
  DEFAULT_PIN,
  DEFAULT_TENANT_ID,
  formatCurrency,
  formatPhoneBR,
} from "@/lib/constants";
import { createUser, deleteUser, updateUser } from "@/lib/data-service";
import type { CrmUser, PixKeyType, ProductFocus, UserRole } from "@/types/crm";

interface ManagerUsersTabProps {
  users: CrmUser[];
  tenantId: string;
  currentManagerId: string;
  userToEditAndApprove?: CrmUser | null;
  onClearUserToEdit?: () => void;
  onOpenQuickAccess?: () => void;
  onRefresh: () => void;
}

interface UserFormState {
  id?: string;
  full_name: string;
  email: string;
  role: UserRole;
  pin: string;
  active: boolean;
  phone: string;
  cpf: string;
  rg: string;
  address: string;
  city: string;
  product_focus: ProductFocus;
  pix_key_type: PixKeyType;
  pix_key: string;
  bank_info: string;
  daily_rate: string;
  default_commission: string;
  manager_notes: string;
}

const EMPTY_FORM: UserFormState = {
  full_name: "",
  email: "",
  role: "rep",
  pin: DEFAULT_PIN,
  active: true,
  phone: "",
  cpf: "",
  rg: "",
  address: "",
  city: "Curitiba - PR",
  product_focus: "ambos",
  pix_key_type: "cpf",
  pix_key: "",
  bank_info: "",
  daily_rate: "120",
  default_commission: "150",
  manager_notes: "",
};

export function ManagerUsersTab({
  users,
  tenantId,
  currentManagerId,
  userToEditAndApprove,
  onClearUserToEdit,
  onOpenQuickAccess,
  onRefresh,
}: ManagerUsersTabProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (userToEditAndApprove) {
      openEdit(userToEditAndApprove, true);
      onClearUserToEdit?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userToEditAndApprove]);

  function openNew(role: UserRole = "rep") {
    setForm({
      ...EMPTY_FORM,
      role,
      email: role === "rep" ? `@${ALLOWED_REP_DOMAIN}` : "",
    });
    setError("");
    setModalOpen(true);
  }

  function openEdit(u: CrmUser, forceActiveTrue = false) {
    setForm({
      id: u.id,
      full_name: u.full_name,
      email: u.email,
      role: u.role,
      pin: u.pin || DEFAULT_PIN,
      active: forceActiveTrue ? true : u.active,
      phone: u.phone || "",
      cpf: u.cpf || "",
      rg: u.rg || "",
      address: u.address || "",
      city: u.city || "",
      product_focus: u.product_focus || "ambos",
      pix_key_type: u.pix_key_type || "cpf",
      pix_key: u.pix_key || "",
      bank_info: u.bank_info || "",
      daily_rate: String(u.daily_rate ?? 0),
      default_commission: String(u.default_commission ?? 0),
      manager_notes: u.manager_notes || "",
    });
    setError("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const emailClean = form.email.trim().toLowerCase();
    if (!form.full_name.trim()) {
      setError("Informe o nome completo.");
      return;
    }
    if (!emailClean || !emailClean.includes("@") || emailClean.startsWith("@")) {
      setError("Informe um e-mail completo válido.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        tenant_id: tenantId || DEFAULT_TENANT_ID,
        full_name: form.full_name.trim(),
        email: emailClean,
        role: form.role,
        pin: form.pin.trim() || DEFAULT_PIN,
        active: form.active,
        phone: form.phone.trim(),
        cpf: form.cpf.trim(),
        rg: form.rg.trim(),
        address: form.address.trim(),
        city: form.city.trim(),
        product_focus: form.product_focus,
        pix_key_type: form.pix_key_type,
        pix_key: form.pix_key.trim(),
        bank_info: form.bank_info.trim(),
        daily_rate: Number(form.daily_rate) || 0,
        default_commission: Number(form.default_commission) || 0,
        manager_notes: form.manager_notes.trim(),
      };

      if (form.id) {
        await updateUser(form.id, payload);
      } else {
        await createUser(payload);
      }

      setModalOpen(false);
      onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao salvar usuário.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(u: CrmUser) {
    await updateUser(u.id, { active: !u.active });
    onRefresh();
  }

  async function handleDelete(u: CrmUser) {
    if (u.id === currentManagerId) {
      alert("Você não pode excluir o seu próprio usuário enquanto está logado.");
      return;
    }
    if (!confirm(`Excluir permanentemente ${u.full_name} (${u.email})?`)) return;
    await deleteUser(u.id);
    onRefresh();
  }

  function copyPix(u: CrmUser) {
    if (!u.pix_key) return;
    navigator.clipboard?.writeText(u.pix_key).catch(() => {});
    setCopiedId(u.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const reps = users.filter((u) => u.role === "rep");
  const managers = users.filter((u) => u.role === "manager");

  return (
    <div className="space-y-6">
      {/* Topo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
            CRUD Rápido · Liberação de Acessos & Dados PIX (Restrito ao Manager)
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-[#2B221A]">
            Equipe Comercial & Liderança
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {onOpenQuickAccess && (
            <button
              type="button"
              onClick={onOpenQuickAccess}
              className="h-11 px-4 rounded-xl bg-[#D59A30] hover:bg-[#EDC36E] text-[#2B221A] text-xs font-extrabold flex items-center gap-2 shadow-sm"
            >
              <QrCode className="w-4 h-4" />
              QR Code / Código Rápido
            </button>
          )}
          <button
            type="button"
            onClick={() => openNew("rep")}
            className="h-11 px-4 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-xs font-bold flex items-center gap-2 shadow-sm"
          >
            <UserPlus className="w-4 h-4 text-[#EDC36E]" />
            Novo Representante (@usevolte)
          </button>
          <button
            type="button"
            onClick={() => openNew("manager")}
            className="h-11 px-4 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#2B221A] text-xs font-bold flex items-center gap-2 border border-[#2B221A]/12"
          >
            <Plus className="w-4 h-4 text-[#3B4E32]" />
            Novo Manager
          </button>
        </div>
      </div>

      {/* REPRESENTANTES */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-[#2B221A]/60">
          Representantes de Campo ({reps.length})
        </h3>

        {reps.length === 0 ? (
          <div className="rounded-2xl bg-white border border-[#2B221A]/10 p-8 text-center text-sm text-[#2B221A]/60">
            Cadastre o primeiro representante clicando em{" "}
            <strong>Novo Representante (@usevolte)</strong>. Assim que preencher os dados,
            o acesso dele é liberado imediatamente com PIN padrão 1234!
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {reps.map((u) => (
              <div
                key={u.id}
                className="rounded-2xl bg-white border border-[#2B221A]/10 p-4 shadow-sm space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-base text-[#2B221A] truncate">
                        {u.full_name}
                      </h4>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          u.active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {u.active ? "Liberado" : "Bloqueado"}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[#3B4E32] truncate">{u.email}</p>
                    <p className="text-[11px] text-[#2B221A]/55 mt-0.5">
                      Foco:{" "}
                      <strong>
                        {u.product_focus === "ofluxo"
                          ? "O!Fluxo"
                          : u.product_focus === "volte_sempre"
                          ? "Volte!Sempre."
                          : "O!Fluxo + Volte!Sempre."}
                      </strong>{" "}
                      · PIN: <strong>{u.pin || DEFAULT_PIN}</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleActive(u)}
                    className={`h-9 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 border transition ${
                      u.active
                        ? "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                        : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200"
                    }`}
                  >
                    {u.active ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    {u.active ? "Bloquear" : "Liberar"}
                  </button>
                </div>

                {/* Documentos & Endereço */}
                <div className="rounded-xl bg-[#FAF8F4] border border-[#2B221A]/8 p-3 text-xs space-y-1 text-[#2B221A]/80">
                  <p className="flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#3B4E32]" />
                    <span>
                      <strong>CPF:</strong> {u.cpf || "—"} · <strong>RG:</strong>{" "}
                      {u.rg || "—"} · <strong>Tel:</strong> {u.phone || "—"}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#D59A30]" />
                    <span>
                      <strong>Mora em:</strong> {u.address || "—"}{" "}
                      {u.city ? `(${u.city})` : ""}
                    </span>
                  </p>
                </div>

                {/* Bloco PIX & Remuneração — EXCLUSIVO MANAGER */}
                <div className="rounded-xl bg-[#FDF8EC] border border-[#D59A30]/35 p-3 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#8C5A00] flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5" />
                      Dados PIX & Remuneração (Só Manager)
                    </span>
                    {u.pix_key && (
                      <button
                        type="button"
                        onClick={() => copyPix(u)}
                        className="px-2.5 py-1 rounded-lg bg-[#D59A30] hover:bg-[#B07E20] text-[#2B221A] font-bold flex items-center gap-1"
                      >
                        {copiedId === u.id ? (
                          <>
                            <Check className="w-3 h-3" /> Copiado!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copiar PIX
                          </>
                        )}
                      </button>
                    )}
                  </div>
                  <p className="text-[#2B221A]">
                    <strong>Chave PIX ({u.pix_key_type || "—"}):</strong>{" "}
                    {u.pix_key || "Não cadastrada"}
                    {u.bank_info ? ` · ${u.bank_info}` : ""}
                  </p>
                  <p className="text-[#2B221A]/80">
                    <strong>Diária:</strong> {formatCurrency(u.daily_rate)} ·{" "}
                    <strong>Comissão padrão:</strong>{" "}
                    {formatCurrency(u.default_commission)}
                  </p>
                  {u.manager_notes && (
                    <p className="text-[#2B221A]/65 italic">{u.manager_notes}</p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(u)}
                    className="h-9 px-3.5 rounded-xl bg-[#F3EFE6] hover:bg-[#E5E0D5] text-[#2B221A] text-xs font-bold flex items-center gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Editar Dados
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(u)}
                    className="h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* MANAGERS / LÍDERES */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-[#2B221A]/60">
          Líderes / Managers ({managers.length})
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {managers.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl bg-[#263322] text-[#FAF8F4] border border-[#3B4E32] p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#EDC36E]" />
                  <h4 className="font-bold text-sm truncate">{m.full_name}</h4>
                </div>
                <p className="text-xs text-[#FAF8F4]/75 mt-1 truncate">{m.email}</p>
                <p className="text-[11px] text-[#EDC36E] mt-1 flex items-center gap-1">
                  <KeyRound className="w-3 h-3" /> PIN atual: {m.pin || DEFAULT_PIN}
                </p>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(m)}
                  className="h-8 px-3 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold"
                >
                  Editar / Trocar PIN
                </button>
                {m.id !== currentManagerId && (
                  <button
                    type="button"
                    onClick={() => handleDelete(m)}
                    className="h-8 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-xs"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* MODAL CRUD USUÁRIO */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2B221A]/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto">
          <div className="bg-[#FAF8F4] w-full max-w-2xl rounded-t-3xl sm:rounded-3xl border border-[#2B221A]/15 shadow-volte-lg max-h-[94vh] flex flex-col overflow-hidden">
            <div className="px-5 py-4 bg-white border-b border-[#2B221A]/10 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3B4E32]">
                  {form.id ? "Editar Cadastro" : "Cadastrar & Liberar Acesso"}
                </p>
                <h3 className="text-lg font-bold text-[#2B221A]">
                  {form.role === "manager" ? "Líder / Manager Volte" : "Representante Volte"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-10 h-10 rounded-xl bg-[#F3EFE6] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto p-5 space-y-4 flex-1">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    Nome completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Ex: Lucas Almeida"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#2B221A]/15 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    Papel no sistema
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) =>
                      setForm({ ...form, role: e.target.value as UserRole })
                    }
                    className="w-full h-11 px-3 rounded-xl bg-white border border-[#2B221A]/15 text-sm font-semibold"
                  >
                    <option value="rep">Representante (@usevolte.com.br)</option>
                    <option value="manager">Manager / Líder (acesso total)</option>
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    E-mail de acesso *
                  </label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder={
                      form.role === "rep"
                        ? `nome@${ALLOWED_REP_DOMAIN}`
                        : "lider@gmail.com"
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#2B221A]/15 text-sm"
                  />
                  {form.role === "rep" &&
                    form.email.includes("@") &&
                    !form.email.toLowerCase().endsWith(`@${ALLOWED_REP_DOMAIN}`) && (
                      <button
                        type="button"
                        onClick={() => {
                          const prefix = form.email.split("@")[0].trim().toLowerCase() || "rep";
                          setForm({ ...form, email: `${prefix}@${ALLOWED_REP_DOMAIN}` });
                        }}
                        className="mt-1.5 text-[11px] font-bold text-[#3B4E32] hover:underline"
                      >
                        ⚡ Converter para {form.email.split("@")[0]}@{ALLOWED_REP_DOMAIN}
                      </button>
                    )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    PIN (padrão 1234)
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={form.pin}
                    onChange={(e) => setForm({ ...form, pin: e.target.value })}
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#2B221A]/15 text-sm font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: formatPhoneBR(e.target.value) })
                    }
                    placeholder="(41) 99999-9999"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#2B221A]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    CPF
                  </label>
                  <input
                    type="text"
                    value={form.cpf}
                    onChange={(e) => setForm({ ...form, cpf: e.target.value })}
                    placeholder="000.000.000-00"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#2B221A]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    RG
                  </label>
                  <input
                    type="text"
                    value={form.rg}
                    onChange={(e) => setForm({ ...form, rg: e.target.value })}
                    placeholder="00.000.000-0"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#2B221A]/15 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    Onde mora (Endereço residencial)
                  </label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="Rua, número, bairro"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#2B221A]/15 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    Cidade / UF
                  </label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder="Curitiba - PR"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-[#2B221A]/15 text-sm"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[#2B221A]/65 mb-1">
                    Produto de atuação
                  </label>
                  <select
                    value={form.product_focus}
                    onChange={(e) =>
                      setForm({ ...form, product_focus: e.target.value as ProductFocus })
                    }
                    className="w-full h-11 px-3 rounded-xl bg-white border border-[#2B221A]/15 text-sm font-medium"
                  >
                    <option value="ambos">Ambos (O!Fluxo + Volte!Sempre.)</option>
                    <option value="ofluxo">Somente O!Fluxo</option>
                    <option value="volte_sempre">Somente Volte!Sempre.</option>
                  </select>
                </div>

                <label className="flex items-center gap-3 px-4 rounded-xl bg-white border border-[#2B221A]/15 cursor-pointer h-11 mt-5">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="w-5 h-5 accent-[#3B4E32]"
                  />
                  <span className="text-sm font-bold text-[#3B4E32]">
                    Acesso liberado imediatamente
                  </span>
                </label>
              </div>

              {/* Seção Financeira / PIX exclusiva do Manager */}
              <div className="rounded-2xl bg-[#FDF8EC] border border-[#D59A30]/40 p-4 space-y-3">
                <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#8C5A00]">
                  Dados Bancários, Chave PIX & Remuneração (Visível APENAS para Managers)
                </p>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#2B221A]/70 mb-1">
                      Tipo Chave PIX
                    </label>
                    <select
                      value={form.pix_key_type}
                      onChange={(e) =>
                        setForm({ ...form, pix_key_type: e.target.value as PixKeyType })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D59A30]/35 text-sm"
                    >
                      <option value="cpf">CPF</option>
                      <option value="telefone">Telefone</option>
                      <option value="email">E-mail</option>
                      <option value="aleatoria">Chave Aleatória</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-[#2B221A]/70 mb-1">
                      Chave PIX para pagamento
                    </label>
                    <input
                      type="text"
                      value={form.pix_key}
                      onChange={(e) => setForm({ ...form, pix_key: e.target.value })}
                      placeholder="Digite a chave PIX do representante"
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D59A30]/35 text-sm font-medium"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#2B221A]/70 mb-1">
                      Banco / Conta / Titular
                    </label>
                    <input
                      type="text"
                      value={form.bank_info}
                      onChange={(e) => setForm({ ...form, bank_info: e.target.value })}
                      placeholder="Ex: Nubank · Titular Lucas"
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D59A30]/35 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#2B221A]/70 mb-1">
                      Valor da Diária (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={form.daily_rate}
                      onChange={(e) => setForm({ ...form, daily_rate: e.target.value })}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D59A30]/35 text-sm font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-[#2B221A]/70 mb-1">
                      Comissão Padrão (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={form.default_commission}
                      onChange={(e) =>
                        setForm({ ...form, default_commission: e.target.value })
                      }
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D59A30]/35 text-sm font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#2B221A]/70 mb-1">
                    Observações internas da liderança
                  </label>
                  <input
                    type="text"
                    value={form.manager_notes}
                    onChange={(e) => setForm({ ...form, manager_notes: e.target.value })}
                    placeholder="Ex: Tablet #03 entregue em 10/12 · ajuda de custo combinada"
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D59A30]/35 text-sm"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-800 font-semibold">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 px-5 rounded-xl bg-[#F3EFE6] text-sm font-bold text-[#2B221A]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-11 px-6 rounded-xl bg-[#3B4E32] hover:bg-[#2A3824] text-[#FAF8F4] text-sm font-bold shadow"
                >
                  {saving ? "Salvando..." : form.id ? "Salvar Alterações" : "Cadastrar e Liberar"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
