import type { AttendedBy, FinancialEntryType, ProductCode, SoundType, VisitStatus } from "@/types/crm";

export const DEFAULT_TENANT_ID = "volte";
export const ALLOWED_REP_DOMAIN = "usevolte.com.br";
export const DEFAULT_PIN = "1234";

export const LEADER_EMAILS = [
  "c2mchip@gmail.com",
  "joaodavies24@gmail.com",
  "joaovictordavies123@gmail.com",
];

export const PRODUCTS: Record<
  ProductCode,
  {
    code: ProductCode;
    name: string;
    subtitle: string;
    segment: string;
    bgClass: string;
    badgeClass: string;
    accentColor: string;
  }
> = {
  ofluxo: {
    code: "ofluxo",
    name: "O!Fluxo",
    subtitle: "Alimentação · Restaurantes · Bares · Delivery",
    segment: "Alimentação",
    bgClass: "bg-[#263322] text-[#FAF8F4]",
    badgeClass: "bg-[#3B4E32] text-[#FAF8F4] border-[#3B4E32]",
    accentColor: "#3B4E32",
  },
  volte_sempre: {
    code: "volte_sempre",
    name: "Volte!Sempre.",
    subtitle: "Varejo · Comércio · Caixa · Estoque",
    segment: "Varejo",
    bgClass: "bg-[#FFF8E6] text-[#2B221A]",
    badgeClass: "bg-[#FFF1CC] text-[#8C5A00] border-[#F2C96B]",
    accentColor: "#FF9F0A",
  },
};

export const VISIT_STATUSES: Record<
  VisitStatus,
  {
    value: VisitStatus;
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
    dotColor: string;
    needsReturnDate?: boolean;
    needsOwnerDays?: boolean;
    needsTechVisitRule?: boolean;
  }
> = {
  em_visita: {
    value: "em_visita",
    label: "Em Visita (Pendente)",
    shortLabel: "Em Visita",
    description: "Foto da fachada tirada — aguardando saída da loja",
    badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
    dotColor: "#D97706",
  },
  voltar_depois: {
    value: "voltar_depois",
    label: "Voltar depois",
    shortLabel: "Voltar depois",
    description: "Agendar retorno futuro no local",
    badgeClass: "bg-sky-100 text-sky-900 border-sky-300",
    dotColor: "#0284C7",
    needsReturnDate: true,
  },
  voltar_tal_dia: {
    value: "voltar_tal_dia",
    label: "Voltar tal dia",
    shortLabel: "Voltar tal dia",
    description: "Retorno combinado em dia e horário específicos",
    badgeClass: "bg-indigo-100 text-indigo-900 border-indigo-300",
    dotColor: "#4F46E5",
    needsReturnDate: true,
  },
  proposta_feita: {
    value: "proposta_feita",
    label: "Proposta feita",
    shortLabel: "Proposta feita",
    description: "Valores e demonstração apresentados ao cliente",
    badgeClass: "bg-purple-100 text-purple-900 border-purple-300",
    dotColor: "#7C3AED",
    needsReturnDate: true,
  },
  vai_pensar: {
    value: "vai_pensar",
    label: "Vai pensar",
    shortLabel: "Vai pensar",
    description: "Cliente pediu tempo para analisar",
    badgeClass: "bg-yellow-100 text-yellow-900 border-yellow-300",
    dotColor: "#CA8A04",
    needsReturnDate: true,
  },
  dono_ausente: {
    value: "dono_ausente",
    label: "Dono ausente",
    shortLabel: "Dono ausente",
    description: "Registrar dia/horário que o dono costuma estar",
    badgeClass: "bg-orange-100 text-orange-900 border-orange-300",
    dotColor: "#EA580C",
    needsOwnerDays: true,
    needsReturnDate: true,
  },
  visita_tecnica: {
    value: "visita_tecnica",
    label: "Agendou visita técnica",
    shortLabel: "Visita técnica",
    description: "SOMENTE após pagamento da mensalidade confirmado",
    badgeClass: "bg-emerald-100 text-emerald-900 border-emerald-400",
    dotColor: "#059669",
    needsTechVisitRule: true,
  },
  fechado: {
    value: "fechado",
    label: "Fechado / Cliente",
    shortLabel: "Fechado",
    description: "Venda concluída e cliente ativo Volte",
    badgeClass: "bg-[#3B4E32] text-[#FAF8F4] border-[#2A3824]",
    dotColor: "#3B4E32",
  },
  sem_interesse: {
    value: "sem_interesse",
    label: "Sem interesse",
    shortLabel: "Sem interesse",
    description: "Não tem perfil ou recusou no momento",
    badgeClass: "bg-stone-200 text-stone-700 border-stone-300",
    dotColor: "#78716C",
  },
};

export const ATTENDED_BY_OPTIONS: { value: AttendedBy; label: string }[] = [
  { value: "dono", label: "Dono(a)" },
  { value: "gerente", label: "Gerente" },
  { value: "funcionario", label: "Funcionário(a)" },
  { value: "outro", label: "Outro" },
];

export const FINANCIAL_TYPES: Record<
  FinancialEntryType,
  { label: string; sign: 1 | -1; badgeClass: string }
> = {
  diaria: { label: "Diária", sign: 1, badgeClass: "bg-[#EEF3EA] text-[#3B4E32] border-[#C9D8BF]" },
  comissao: { label: "Comissão", sign: 1, badgeClass: "bg-[#FDF3DF] text-[#9A6708] border-[#ECCB82]" },
  bonus: { label: "Bônus", sign: 1, badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200" },
  desconto: { label: "Desconto / Adiantamento", sign: -1, badgeClass: "bg-rose-50 text-rose-800 border-rose-200" },
};

export const SOUND_OPTIONS: { value: SoundType; label: string; desc: string }[] = [
  { value: "chime", label: "Sino / Atenção", desc: "Toque limpo e agradável para recados" },
  { value: "ping", label: "Chamada do Líder", desc: "Toque duplo rápido para chamar atenção" },
  { value: "urgent", label: "Alerta Urgente", desc: "Sirene curta de alta prioridade" },
  { value: "celebration", label: "Meta / Venda 🎉", desc: "Fanfarra comemorativa para a equipe" },
];

export const WEEKDAYS_QUICK = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const SHIFTS_QUICK = ["Manhã", "Almoço", "Tarde", "Noite"];

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value || 0);
}

export function formatPhoneBR(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10)
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function formatDateTimeBR(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDateBR(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export function isRecentlyOnline(lastSeenAt: string | null, isOnlineFlag?: boolean): boolean {
  if (!lastSeenAt) return Boolean(isOnlineFlag);
  const diffMs = Date.now() - new Date(lastSeenAt).getTime();
  return Boolean(isOnlineFlag) && diffMs < 1000 * 60 * 3; // 3 minutos
}
