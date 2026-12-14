export type UserRole = "manager" | "rep";

export type ProductCode = "ofluxo" | "volte_sempre";

export type ProductFocus = "ambos" | ProductCode;

export type WorkflowStage = "facade_captured" | "completed";

export type AttendedBy = "" | "dono" | "gerente" | "funcionario" | "outro";

export type VisitStatus =
  | "em_visita"
  | "voltar_depois"
  | "proposta_feita"
  | "vai_pensar"
  | "voltar_tal_dia"
  | "dono_ausente"
  | "visita_tecnica"
  | "fechado"
  | "sem_interesse";

export type PixKeyType = "" | "cpf" | "telefone" | "email" | "aleatoria";

export type FinancialEntryType = "diaria" | "comissao" | "bonus" | "desconto";

export type FinancialEntryStatus = "pending" | "paid";

export type SoundType = "chime" | "urgent" | "celebration" | "ping";

export interface Tenant {
  id: string;
  name: string;
  allowed_rep_domain: string;
  whatsapp_group_name: string;
  whatsapp_group_url: string;
  created_at?: string;
  updated_at?: string;
}

export interface CrmUser {
  id: string;
  tenant_id: string;
  email: string;
  pin: string;
  role: UserRole;
  active: boolean;
  full_name: string;
  phone: string;
  cpf: string;
  rg: string;
  address: string;
  city: string;
  product_focus: ProductFocus;
  // Exclusivo Manager
  pix_key_type: PixKeyType;
  pix_key: string;
  bank_info: string;
  daily_rate: number;
  default_commission: number;
  manager_notes: string;
  // Tempo real nos tablets
  is_online: boolean;
  last_seen_at: string | null;
  current_lat: number | null;
  current_lng: number | null;
  current_address: string;
  current_product: string;
  device_info: string;
  created_at: string;
  updated_at?: string;
}

export interface SafeRepSession {
  id: string;
  tenant_id: string;
  email: string;
  role: UserRole;
  active: boolean;
  full_name: string;
  product_focus: ProductFocus;
  city: string;
}

export interface Visit {
  id: string;
  tenant_id: string;
  rep_id: string;
  product: ProductCode;
  workflow_stage: WorkflowStage;
  facade_photo_url: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string;
  neighborhood: string;
  city: string;
  store_name: string;
  contact_name: string;
  contact_phone: string;
  attended_by: AttendedBy;
  status: VisitStatus;
  return_date: string | null;
  owner_usual_days: string;
  monthly_fee_paid: boolean;
  technical_visit_date: string | null;
  observations: string;
  created_at: string;
  updated_at: string;
  // Enriched client-side
  rep_name?: string;
  rep_email?: string;
}

export interface FinancialEntry {
  id: string;
  tenant_id: string;
  rep_id: string;
  visit_id: string | null;
  entry_type: FinancialEntryType;
  product: "geral" | ProductCode;
  description: string;
  amount: number;
  status: FinancialEntryStatus;
  reference_date: string;
  paid_at: string | null;
  payment_note: string;
  created_by: string | null;
  created_at: string;
}

export interface SoundAlert {
  id: string;
  tenant_id: string;
  target_rep_id: string | null;
  sender_id: string | null;
  sender_name: string;
  sound_type: SoundType;
  title: string;
  message: string;
  speak_tts: boolean;
  acknowledged_by: string[];
  created_at: string;
}
