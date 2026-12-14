import {
  ATTENDED_BY_OPTIONS,
  PRODUCTS,
  VISIT_STATUSES,
  formatCurrency,
  formatDateBR,
  formatDateTimeBR,
} from "@/lib/constants";
import { buildGoogleMapsUrl } from "@/lib/geo";
import type { CrmUser, FinancialEntry, Visit } from "@/types/crm";

export function formatVisitForWhatsApp(visit: Visit, repName?: string): string {
  const product = PRODUCTS[visit.product];
  const status = VISIT_STATUSES[visit.status];
  const attendedLabel =
    ATTENDED_BY_OPTIONS.find((o) => o.value === visit.attended_by)?.label || "Não informado";
  const mapsUrl = buildGoogleMapsUrl(visit.latitude, visit.longitude, visit.address);

  const lines = [
    `*VOLTE. CRM — ${product.name.toUpperCase()}*`,
    `📍 *Local:* ${visit.store_name || "A preencher"}`,
    `🏷️ *Status:* ${status.label}`,
    `👤 *Representante:* ${repName || visit.rep_name || "Equipe Volte"}`,
    `🤝 *Quem atendeu:* ${attendedLabel}`,
  ];

  if (visit.contact_phone || visit.contact_name) {
    lines.push(
      `📞 *Contato:* ${visit.contact_name || "Sem nome"} ${
        visit.contact_phone ? `(${visit.contact_phone})` : ""
      }`
    );
  }
  if (visit.return_date) {
    lines.push(`📅 *Retorno agendado:* ${formatDateTimeBR(visit.return_date)}`);
  }
  if (visit.owner_usual_days) {
    lines.push(`🕒 *Dono costuma estar:* ${visit.owner_usual_days}`);
  }
  if (visit.status === "visita_tecnica") {
    lines.push(
      `🛠️ *Visita Técnica:* ${
        visit.technical_visit_date ? formatDateTimeBR(visit.technical_visit_date) : "Agendada"
      } (${visit.monthly_fee_paid ? "Mensalidade PAGA ✅" : "Pendente mensalidade"})`
    );
  }
  if (visit.address) {
    lines.push(`🗺️ *Endereço:* ${visit.address}`);
  }
  lines.push(`📌 *Google Maps:* ${mapsUrl}`);
  if (visit.observations) {
    lines.push(`📝 *Obs:* ${visit.observations}`);
  }
  if (visit.facade_photo_url && visit.facade_photo_url.startsWith("http")) {
    lines.push(`📸 *Fachada:* ${visit.facade_photo_url}`);
  }

  return lines.join("\n");
}

export function formatDailySummaryForWhatsApp(
  visits: Visit[],
  users: CrmUser[],
  productFilter: "all" | "ofluxo" | "volte_sempre" = "all"
): string {
  const todayStr = new Date().toISOString().slice(0, 10);
  const filtered = visits.filter((v) => {
    const isToday = v.created_at.slice(0, 10) === todayStr;
    const matchesProd = productFilter === "all" || v.product === productFilter;
    return isToday && matchesProd;
  });

  const ofluxoCount = filtered.filter((v) => v.product === "ofluxo").length;
  const sempreCount = filtered.filter((v) => v.product === "volte_sempre").length;
  const proposals = filtered.filter((v) => v.status === "proposta_feita").length;
  const techVisits = filtered.filter((v) => v.status === "visita_tecnica").length;
  const closed = filtered.filter((v) => v.status === "fechado").length;
  const pendingFacade = filtered.filter((v) => v.workflow_stage === "facade_captured").length;

  const repCounts = new Map<string, number>();
  filtered.forEach((v) => {
    const name = users.find((u) => u.id === v.rep_id)?.full_name || "Representante";
    repCounts.set(name, (repCounts.get(name) || 0) + 1);
  });

  const title =
    productFilter === "ofluxo"
      ? "RESUMO DO DIA — O!FLUXO"
      : productFilter === "volte_sempre"
      ? "RESUMO DO DIA — VOLTE!SEMPRE."
      : "RESUMO COMERCIAL DO DIA — VOLTE.";

  const lines = [
    `*${title}* (${formatDateBR(todayStr)})`,
    ``,
    `🏪 *Total de visitas hoje:* ${filtered.length}`,
    productFilter === "all"
      ? `🍽️ *O!Fluxo:* ${ofluxoCount}   |   🛍️ *Volte!Sempre.:* ${sempreCount}`
      : "",
    `📄 *Propostas feitas:* ${proposals}`,
    `🛠️ *Visitas técnicas (mensalidade paga):* ${techVisits}`,
    `✅ *Fechamentos:* ${closed}`,
    pendingFacade > 0 ? `⏳ *Em visita agora:* ${pendingFacade}` : "",
    ``,
    `*Ranking por representante:*`,
    ...(repCounts.size > 0
      ? Array.from(repCounts.entries())
          .sort((a, b) => b[1] - a[1])
          .map(([name, count]) => `• ${name}: ${count} visita(s)`)
      : ["• Nenhuma visita registrada hoje ainda."]),
  ].filter(Boolean);

  return lines.join("\n");
}

export function formatFinancialStatementForWhatsApp(
  rep: CrmUser,
  entries: FinancialEntry[]
): string {
  const pending = entries
    .filter((e) => e.status === "pending")
    .reduce((acc, e) => acc + (e.entry_type === "desconto" ? -Math.abs(e.amount) : e.amount), 0);
  const paid = entries
    .filter((e) => e.status === "paid")
    .reduce((acc, e) => acc + (e.entry_type === "desconto" ? -Math.abs(e.amount) : e.amount), 0);

  const lines = [
    `*EXTRATO VOLTE. — ${rep.full_name.toUpperCase()}*`,
    `💰 *A Pagar:* ${formatCurrency(pending)}`,
    `✅ *Total Pago:* ${formatCurrency(paid)}`,
    ``,
    `*Últimos lançamentos:*`,
    ...entries.slice(0, 12).map((e) => {
      const icon = e.status === "paid" ? "✅" : "⏳";
      const sign = e.entry_type === "desconto" ? "-" : "+";
      return `${icon} ${formatDateBR(e.reference_date)} | ${e.description} (${sign}${formatCurrency(
        Math.abs(e.amount)
      )})`;
    }),
  ];

  return lines.join("\n");
}

export function openWhatsAppShare(text: string, phoneNumber?: string) {
  const cleanPhone = phoneNumber ? phoneNumber.replace(/\D/g, "") : "";
  const fullPhone =
    cleanPhone && cleanPhone.length <= 11 ? `55${cleanPhone}` : cleanPhone;
  const url = fullPhone
    ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank", "noopener,noreferrer");
}
