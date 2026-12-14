import {
  ALLOWED_REP_DOMAIN,
  DEFAULT_PIN,
  DEFAULT_TENANT_ID,
  LEADER_EMAILS,
} from "@/lib/constants";
import { blobToDataUrl, compressImageFile } from "@/lib/geo";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";
import type {
  CrmUser,
  FinancialEntry,
  ProductCode,
  SafeRepSession,
  SoundAlert,
  SoundType,
  Tenant,
  Visit,
} from "@/types/crm";

const DEMO_KEYS = {
  tenant: "volte_crm_demo_tenant_v1",
  users: "volte_crm_demo_users_v1",
  visits: "volte_crm_demo_visits_v1",
  finance: "volte_crm_demo_finance_v1",
  alerts: "volte_crm_demo_alerts_v1",
};

function generateId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function getDemoChannel(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return null;
  return new BroadcastChannel("volte_crm_realtime_demo");
}

function notifyDemoChange(table: string) {
  const ch = getDemoChannel();
  if (ch) {
    ch.postMessage({ table, ts: Date.now() });
    ch.close();
  }
}

function seedDemoData() {
  if (typeof window === "undefined") return;
  if (!localStorage.getItem(DEMO_KEYS.tenant)) {
    const tenant: Tenant = {
      id: DEFAULT_TENANT_ID,
      name: "Volte.",
      allowed_rep_domain: ALLOWED_REP_DOMAIN,
      whatsapp_group_name: "Equipe Comercial Volte.",
      whatsapp_group_url: "",
    };
    localStorage.setItem(DEMO_KEYS.tenant, JSON.stringify(tenant));
  }

  if (!localStorage.getItem(DEMO_KEYS.users)) {
    const now = new Date().toISOString();
    const initialUsers: CrmUser[] = [
      {
        id: "11111111-1111-4111-8111-111111111101",
        tenant_id: DEFAULT_TENANT_ID,
        email: "c2mchip@gmail.com",
        pin: DEFAULT_PIN,
        role: "manager",
        active: true,
        full_name: "Liderança Volte (C2M)",
        phone: "(41) 99582-6663",
        cpf: "",
        rg: "",
        address: "Curitiba, PR",
        city: "Curitiba - PR",
        product_focus: "ambos",
        pix_key_type: "",
        pix_key: "",
        bank_info: "",
        daily_rate: 0,
        default_commission: 0,
        manager_notes: "Líder administrador Volte.",
        is_online: true,
        last_seen_at: now,
        current_lat: -25.4284,
        current_lng: -49.2733,
        current_address: "Centro, Curitiba - PR",
        current_product: "ofluxo",
        device_info: "Desktop",
        created_at: now,
      },
      {
        id: "11111111-1111-4111-8111-111111111102",
        tenant_id: DEFAULT_TENANT_ID,
        email: "joaodavies24@gmail.com",
        pin: DEFAULT_PIN,
        role: "manager",
        active: true,
        full_name: "João Davies",
        phone: "",
        cpf: "",
        rg: "",
        address: "Curitiba, PR",
        city: "Curitiba - PR",
        product_focus: "ambos",
        pix_key_type: "",
        pix_key: "",
        bank_info: "",
        daily_rate: 0,
        default_commission: 0,
        manager_notes: "Líder administrador Volte.",
        is_online: false,
        last_seen_at: now,
        current_lat: null,
        current_lng: null,
        current_address: "",
        current_product: "ambos",
        device_info: "",
        created_at: now,
      },
      {
        id: "11111111-1111-4111-8111-111111111103",
        tenant_id: DEFAULT_TENANT_ID,
        email: "joaovictordavies123@gmail.com",
        pin: DEFAULT_PIN,
        role: "manager",
        active: true,
        full_name: "João Victor Davies",
        phone: "",
        cpf: "",
        rg: "",
        address: "Curitiba, PR",
        city: "Curitiba - PR",
        product_focus: "ambos",
        pix_key_type: "",
        pix_key: "",
        bank_info: "",
        daily_rate: 0,
        default_commission: 0,
        manager_notes: "Líder administrador Volte.",
        is_online: false,
        last_seen_at: now,
        current_lat: null,
        current_lng: null,
        current_address: "",
        current_product: "ambos",
        device_info: "",
        created_at: now,
      },
      {
        id: "22222222-2222-4222-8222-222222222201",
        tenant_id: DEFAULT_TENANT_ID,
        email: "demo@usevolte.com.br",
        pin: DEFAULT_PIN,
        role: "rep",
        active: true,
        full_name: "Representante Demo Volte",
        phone: "(41) 99999-0001",
        cpf: "000.000.000-00",
        rg: "00.000.000-0",
        address: "Rua XV de Novembro, 120 - Centro",
        city: "Curitiba - PR",
        product_focus: "ambos",
        pix_key_type: "cpf",
        pix_key: "000.000.000-00",
        bank_info: "Nubank · Ag 0001",
        daily_rate: 120,
        default_commission: 150,
        manager_notes: "Conta exemplo no modo demonstração.",
        is_online: true,
        last_seen_at: now,
        current_lat: -25.4321,
        current_lng: -49.2712,
        current_address: "Rua XV de Novembro - Centro, Curitiba",
        current_product: "ofluxo",
        device_info: "Tablet Android",
        created_at: now,
      },
    ];
    localStorage.setItem(DEMO_KEYS.users, JSON.stringify(initialUsers));
  }

  if (!localStorage.getItem(DEMO_KEYS.visits)) {
    localStorage.setItem(DEMO_KEYS.visits, JSON.stringify([]));
  }
  if (!localStorage.getItem(DEMO_KEYS.finance)) {
    localStorage.setItem(DEMO_KEYS.finance, JSON.stringify([]));
  }
  if (!localStorage.getItem(DEMO_KEYS.alerts)) {
    localStorage.setItem(DEMO_KEYS.alerts, JSON.stringify([]));
  }
}

function readDemo<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  seedDemoData();
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeDemo<T>(key: string, value: T, table: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem(key, JSON.stringify(value));
  notifyDemoChange(table);
}

// ============================================================================
// AUTH & SESSION (PIN simples na tabela crm_users — sem Supabase Auth)
// Novo fluxo:
// - Qualquer novo e-mail entra direto na Sala de Espera (active = false)
//   para o Manager preencher os dados e clicar em Liberar Acesso.
// - Código / QR do Manager cria e entra direto com @usevolte.com.br ativo!
// ============================================================================
export interface LoginCheckResult {
  status: "ok" | "waiting" | "needs_pin" | "not_found" | "blocked" | "invalid_domain" | "wrong_pin";
  session?: SafeRepSession;
  userName?: string;
  role?: "manager" | "rep";
  message?: string;
}

function toSafeSession(user: Pick<CrmUser, "id" | "tenant_id" | "email" | "role" | "active" | "full_name" | "product_focus" | "city">): SafeRepSession {
  return {
    id: user.id,
    tenant_id: user.tenant_id,
    email: user.email,
    role: user.role,
    active: user.active,
    full_name: user.full_name,
    product_focus: user.product_focus,
    city: user.city,
  };
}

function guessNameFromEmail(email: string): string {
  const local = email.split("@")[0] || "Novo Representante";
  const cleaned = local
    .replace(/[._-]+/g, " ")
    .replace(/\d+/g, " ")
    .trim();
  if (!cleaned) return "Novo Representante";
  return cleaned
    .split(/\s+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function slugifyName(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 16);
}

export async function fetchSessionUser(userId: string): Promise<SafeRepSession | null> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("crm_users")
      .select("id, tenant_id, email, role, active, full_name, product_focus, city")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) return null;
    return toSafeSession(data as CrmUser);
  }
  const all = readDemo<CrmUser[]>(DEMO_KEYS.users, []);
  const found = all.find((u) => u.id === userId);
  return found ? toSafeSession(found) : null;
}

export async function authenticateUser(
  rawEmail: string,
  pinAttempt?: string
): Promise<LoginCheckResult> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !email.includes("@") || !email.split("@")[1]?.includes(".")) {
    return { status: "invalid_domain", message: "Informe um e-mail válido." };
  }

  const isLeaderEmail = LEADER_EMAILS.includes(email);
  const now = new Date().toISOString();
  let user: CrmUser | null = null;

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("crm_users")
      .select("id, tenant_id, email, pin, role, active, full_name, product_focus, city")
      .ilike("email", email)
      .maybeSingle();

    if (error) {
      return {
        status: "not_found",
        message: `Erro ao consultar banco: ${error.message}`,
      };
    }
    user = data as CrmUser | null;
  } else {
    const all = readDemo<CrmUser[]>(DEMO_KEYS.users, []);
    user = all.find((u) => u.email.toLowerCase() === email) || null;
  }

  // Novo acesso: cria automaticamente como pendente (active = false) e entra na tela de espera!
  if (!user) {
    if (isLeaderEmail) {
      return {
        status: "not_found",
        message: "Conta de liderança não encontrada no banco. Verifique o SQL inicial.",
      };
    }

    const newRecord = {
      tenant_id: DEFAULT_TENANT_ID,
      email,
      pin: DEFAULT_PIN,
      role: "rep" as const,
      active: false,
      full_name: guessNameFromEmail(email),
      phone: "",
      cpf: "",
      rg: "",
      address: "",
      city: "Curitiba - PR",
      product_focus: "ambos" as const,
      pix_key_type: "cpf" as const,
      pix_key: "",
      bank_info: "",
      daily_rate: 0,
      default_commission: 0,
      manager_notes: "Solicitou acesso pelo tablet — aguardando cadastro e liberação.",
      is_online: true,
      last_seen_at: now,
      device_info:
        typeof navigator !== "undefined" && /iPad|Tablet|Android/i.test(navigator.userAgent)
          ? "Tablet / Mobile"
          : "Navegador Web",
    };

    if (isSupabaseConfigured) {
      const sb = getSupabaseClient()!;
      const { data, error } = await sb
        .from("crm_users")
        .insert(newRecord)
        .select("id, tenant_id, email, pin, role, active, full_name, product_focus, city")
        .single();
      if (error) {
        return {
          status: "not_found",
          message: `Erro ao registrar acesso: ${error.message}`,
        };
      }
      user = data as CrmUser;
    } else {
      const all = readDemo<CrmUser[]>(DEMO_KEYS.users, []);
      const created: CrmUser = {
        ...newRecord,
        id: generateId(),
        current_lat: null,
        current_lng: null,
        current_address: "",
        current_product: "ofluxo",
        created_at: now,
        updated_at: now,
      };
      writeDemo(DEMO_KEYS.users, [...all, created], "crm_users");
      user = created;
    }

    return {
      status: "waiting",
      session: toSafeSession(user),
    };
  }

  // Representante aguardando liberação -> entra na tela de aguardar sem bloquear com erro
  if (!user.active) {
    if (user.role === "manager") {
      return {
        status: "blocked",
        message: "Conta de Manager inativa. Contate outro líder.",
      };
    }
    await sendRepHeartbeat(user.id, { is_online: true }).catch(() => {});
    return {
      status: "waiting",
      session: toSafeSession(user),
    };
  }

  const storedPin = (user.pin || DEFAULT_PIN).trim();

  // Representantes ativos com PIN padrão 1234 entram direto sem pedir senha!
  if (user.role === "rep" && storedPin === DEFAULT_PIN && !pinAttempt) {
    return {
      status: "ok",
      session: toSafeSession(user),
    };
  }

  // Managers (ou representantes com PIN personalizado) informam o PIN de 4 dígitos (padrão 1234)
  if (!pinAttempt) {
    return {
      status: "needs_pin",
      userName: user.full_name,
      role: user.role,
    };
  }

  if (pinAttempt.trim() !== storedPin) {
    return {
      status: "wrong_pin",
      userName: user.full_name,
      role: user.role,
      message: "PIN incorreto. Tente novamente.",
    };
  }

  return {
    status: "ok",
    session: toSafeSession(user),
  };
}

// ============================================================================
// CÓDIGO / QR DE ACESSO RÁPIDO DO MANAGER (gera @usevolte.com.br ativo)
// ============================================================================
export function extractQuickCode(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";
  try {
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      const u = new URL(trimmed);
      const param = u.searchParams.get("codigo") || u.searchParams.get("code");
      if (param) return param.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
    }
  } catch {
    // ignore URL parse error
  }
  const match = trimmed.toUpperCase().match(/(?:VOLTE-?)?([A-Z0-9]{4,8})$/);
  return match ? match[1] : trimmed.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

export async function createQuickAccessAccount(options: {
  tenantId?: string;
  customName?: string;
  productFocus?: "ambos" | "ofluxo" | "volte_sempre";
}): Promise<{ code: string; user: CrmUser }> {
  const code = String(Math.floor(1000 + Math.random() * 9000));
  const slug = options.customName ? slugifyName(options.customName) : "";
  const prefix = slug || "tablet";
  const fakeEmail = `${prefix}-${code}@${ALLOWED_REP_DOMAIN}`;
  const fullName = options.customName?.trim() || `Tablet Acesso #${code}`;

  const created = await createUser({
    tenant_id: options.tenantId || DEFAULT_TENANT_ID,
    email: fakeEmail,
    pin: DEFAULT_PIN,
    role: "rep",
    active: true,
    full_name: fullName,
    phone: "",
    cpf: "",
    rg: "",
    address: "",
    city: "Curitiba - PR",
    product_focus: options.productFocus || "ambos",
    pix_key_type: "cpf",
    pix_key: "",
    bank_info: "",
    daily_rate: 0,
    default_commission: 0,
    manager_notes: `[CODIGO:${code}] Acesso rápido criado por QR/Código — pode completar os dados depois.`,
  });

  return { code, user: created };
}

export async function loginWithQuickCode(rawInput: string): Promise<LoginCheckResult> {
  const code = extractQuickCode(rawInput);
  if (!code || code.length < 4) {
    return {
      status: "not_found",
      message: "Código inválido. Digite o código de 4 dígitos exibido no painel do Manager.",
    };
  }

  let matched: CrmUser | null = null;
  const tag = `[CODIGO:${code}]`;

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("crm_users")
      .select("id, tenant_id, email, pin, role, active, full_name, product_focus, city, manager_notes")
      .or(`manager_notes.ilike.%${tag}%,email.ilike.%-${code}@${ALLOWED_REP_DOMAIN}`)
      .order("created_at", { ascending: false })
      .limit(1);

    if (error) {
      return {
        status: "not_found",
        message: `Erro ao validar código: ${error.message}`,
      };
    }
    matched = (data?.[0] as CrmUser) || null;
  } else {
    const all = readDemo<CrmUser[]>(DEMO_KEYS.users, []);
    matched =
      all.find(
        (u) =>
          (u.manager_notes || "").toUpperCase().includes(tag) ||
          u.email.toLowerCase().endsWith(`-${code.toLowerCase()}@${ALLOWED_REP_DOMAIN}`)
      ) || null;
  }

  if (!matched) {
    return {
      status: "not_found",
      message: `Código "${code}" não encontrado. Peça ao Manager para gerar um novo código no painel.`,
    };
  }

  await sendRepHeartbeat(matched.id, { is_online: true }).catch(() => {});

  return {
    status: matched.active ? "ok" : "waiting",
    session: toSafeSession(matched),
  };
}

// ============================================================================
// TENANT SETTINGS (WhatsApp Group & Multitenant)
// ============================================================================
export async function fetchTenant(tenantId = DEFAULT_TENANT_ID): Promise<Tenant> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data } = await sb.from("tenants").select("*").eq("id", tenantId).maybeSingle();
    if (data) return data as Tenant;
  }
  return readDemo<Tenant>(DEMO_KEYS.tenant, {
    id: tenantId,
    name: "Volte.",
    allowed_rep_domain: ALLOWED_REP_DOMAIN,
    whatsapp_group_name: "Equipe Comercial Volte.",
    whatsapp_group_url: "",
  });
}

export async function updateTenantSettings(
  tenantId: string,
  patch: Partial<Pick<Tenant, "whatsapp_group_name" | "whatsapp_group_url" | "name">>
): Promise<Tenant> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("tenants")
      .update(patch)
      .eq("id", tenantId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Tenant;
  }
  const current = await fetchTenant(tenantId);
  const updated = { ...current, ...patch, updated_at: new Date().toISOString() };
  writeDemo(DEMO_KEYS.tenant, updated, "tenants");
  return updated;
}

// ============================================================================
// PRESENCE HEARTBEAT (Tablets Online em Tempo Real)
// ============================================================================
export async function sendRepHeartbeat(
  userId: string,
  payload: {
    is_online: boolean;
    current_lat?: number | null;
    current_lng?: number | null;
    current_address?: string;
    current_product?: string;
    device_info?: string;
  }
): Promise<void> {
  const now = new Date().toISOString();
  const updateObj: Record<string, unknown> = {
    is_online: payload.is_online,
    last_seen_at: now,
  };
  if (payload.current_lat !== undefined) updateObj.current_lat = payload.current_lat;
  if (payload.current_lng !== undefined) updateObj.current_lng = payload.current_lng;
  if (payload.current_address !== undefined) updateObj.current_address = payload.current_address;
  if (payload.current_product !== undefined) updateObj.current_product = payload.current_product;
  if (payload.device_info !== undefined) updateObj.device_info = payload.device_info;

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    await sb.from("crm_users").update(updateObj).eq("id", userId);
    return;
  }

  const users = readDemo<CrmUser[]>(DEMO_KEYS.users, []);
  const next = users.map((u) => (u.id === userId ? { ...u, ...updateObj } : u));
  writeDemo(DEMO_KEYS.users, next, "crm_users");
}

// ============================================================================
// USERS CRUD (Manager)
// ============================================================================
export async function fetchAllUsers(tenantId = DEFAULT_TENANT_ID): Promise<CrmUser[]> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("crm_users")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("role", { ascending: true })
      .order("full_name", { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as CrmUser[];
  }
  return readDemo<CrmUser[]>(DEMO_KEYS.users, []);
}

export async function createUser(
  payload: Omit<CrmUser, "id" | "created_at" | "updated_at" | "is_online" | "last_seen_at" | "current_lat" | "current_lng" | "current_address" | "current_product" | "device_info">
): Promise<CrmUser> {
  const cleanEmail = payload.email.trim().toLowerCase();

  const record = {
    ...payload,
    email: cleanEmail,
    pin: (payload.pin || DEFAULT_PIN).trim(),
    daily_rate: Number(payload.daily_rate) || 0,
    default_commission: Number(payload.default_commission) || 0,
  };

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb.from("crm_users").insert(record).select("*").single();
    if (error) throw new Error(error.message);
    return data as CrmUser;
  }

  const users = readDemo<CrmUser[]>(DEMO_KEYS.users, []);
  if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error("Já existe um usuário cadastrado com este e-mail.");
  }
  const now = new Date().toISOString();
  const created: CrmUser = {
    ...record,
    id: generateId(),
    is_online: false,
    last_seen_at: null,
    current_lat: null,
    current_lng: null,
    current_address: "",
    current_product: "ofluxo",
    device_info: "",
    created_at: now,
    updated_at: now,
  };
  writeDemo(DEMO_KEYS.users, [...users, created], "crm_users");
  return created;
}

export async function updateUser(
  userId: string,
  patch: Partial<CrmUser>
): Promise<CrmUser> {
  const cleanPatch: Partial<CrmUser> = { ...patch };
  if (cleanPatch.email) {
    cleanPatch.email = cleanPatch.email.trim().toLowerCase();
  }

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("crm_users")
      .update(cleanPatch)
      .eq("id", userId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as CrmUser;
  }

  const users = readDemo<CrmUser[]>(DEMO_KEYS.users, []);
  let updated: CrmUser | null = null;
  const next = users.map((u) => {
    if (u.id === userId) {
      updated = { ...u, ...cleanPatch, updated_at: new Date().toISOString() };
      return updated;
    }
    return u;
  });
  if (!updated) throw new Error("Usuário não encontrado.");
  writeDemo(DEMO_KEYS.users, next, "crm_users");
  return updated;
}

export async function deleteUser(userId: string): Promise<void> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { error } = await sb.from("crm_users").delete().eq("id", userId);
    if (error) throw new Error(error.message);
    return;
  }
  const users = readDemo<CrmUser[]>(DEMO_KEYS.users, []);
  writeDemo(
    DEMO_KEYS.users,
    users.filter((u) => u.id !== userId),
    "crm_users"
  );
}

// ============================================================================
// FACADE PHOTO UPLOAD (Supabase Storage bucket 'fachadas' + compression)
// ============================================================================
export async function uploadFacadePhoto(
  file: File,
  tenantId: string,
  repId: string
): Promise<string> {
  const compressed = await compressImageFile(file, 1200, 0.78);

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const filename = `${tenantId}/${repId}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.jpg`;

    const { error } = await sb.storage.from("fachadas").upload(filename, compressed, {
      contentType: "image/jpeg",
      upsert: false,
    });

    if (!error) {
      const { data } = sb.storage.from("fachadas").getPublicUrl(filename);
      if (data?.publicUrl) return data.publicUrl;
    }
    // Fallback para dataURL comprimido se bucket ainda não existir
    const smaller = await compressImageFile(file, 720, 0.65);
    return blobToDataUrl(smaller);
  }

  const smaller = await compressImageFile(file, 720, 0.65);
  return blobToDataUrl(smaller);
}

// ============================================================================
// VISITS (Prospecções)
// ============================================================================
export async function fetchVisits(options: {
  tenantId?: string;
  repId?: string;
}): Promise<Visit[]> {
  const tenantId = options.tenantId || DEFAULT_TENANT_ID;
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    let query = sb
      .from("visits")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false });

    if (options.repId) {
      query = query.eq("rep_id", options.repId);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data || []) as Visit[];
  }

  const all = readDemo<Visit[]>(DEMO_KEYS.visits, []);
  return all
    .filter((v) => v.tenant_id === tenantId && (!options.repId || v.rep_id === options.repId))
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function createFacadeVisit(payload: {
  tenant_id: string;
  rep_id: string;
  product: ProductCode;
  facade_photo_url: string | null;
  latitude: number | null;
  longitude: number | null;
  address: string;
  neighborhood: string;
  city: string;
}): Promise<Visit> {
  const record = {
    ...payload,
    workflow_stage: "facade_captured" as const,
    store_name: "",
    contact_name: "",
    contact_phone: "",
    attended_by: "" as const,
    status: "em_visita" as const,
    return_date: null,
    owner_usual_days: "",
    monthly_fee_paid: false,
    technical_visit_date: null,
    observations: "",
  };

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb.from("visits").insert(record).select("*").single();
    if (error) throw new Error(error.message);
    return data as Visit;
  }

  const visits = readDemo<Visit[]>(DEMO_KEYS.visits, []);
  const now = new Date().toISOString();
  const created: Visit = {
    ...record,
    id: generateId(),
    created_at: now,
    updated_at: now,
  };
  writeDemo(DEMO_KEYS.visits, [created, ...visits], "visits");
  return created;
}

export async function updateVisit(
  visitId: string,
  patch: Partial<Visit>
): Promise<Visit> {
  const cleanPatch = { ...patch };
  delete cleanPatch.rep_name;
  delete cleanPatch.rep_email;

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("visits")
      .update(cleanPatch)
      .eq("id", visitId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as Visit;
  }

  const visits = readDemo<Visit[]>(DEMO_KEYS.visits, []);
  let updated: Visit | null = null;
  const next = visits.map((v) => {
    if (v.id === visitId) {
      updated = { ...v, ...cleanPatch, updated_at: new Date().toISOString() };
      return updated;
    }
    return v;
  });
  if (!updated) throw new Error("Visita não encontrada.");
  writeDemo(DEMO_KEYS.visits, next, "visits");
  return updated;
}

export async function deleteVisit(visitId: string): Promise<void> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { error } = await sb.from("visits").delete().eq("id", visitId);
    if (error) throw new Error(error.message);
    return;
  }
  const visits = readDemo<Visit[]>(DEMO_KEYS.visits, []);
  writeDemo(
    DEMO_KEYS.visits,
    visits.filter((v) => v.id !== visitId),
    "visits"
  );
}

// ============================================================================
// FINANCIAL ENTRIES (Extrato Manager: Diárias + Comissões)
// ============================================================================
export async function fetchFinancialEntries(
  tenantId = DEFAULT_TENANT_ID
): Promise<FinancialEntry[]> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("financial_entries")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("reference_date", { ascending: false })
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as FinancialEntry[];
  }
  return readDemo<FinancialEntry[]>(DEMO_KEYS.finance, []);
}

export async function createFinancialEntry(
  payload: Omit<FinancialEntry, "id" | "created_at">
): Promise<FinancialEntry> {
  const record = {
    ...payload,
    amount: Math.abs(Number(payload.amount) || 0),
  };

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("financial_entries")
      .insert(record)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as FinancialEntry;
  }

  const all = readDemo<FinancialEntry[]>(DEMO_KEYS.finance, []);
  const created: FinancialEntry = {
    ...record,
    id: generateId(),
    created_at: new Date().toISOString(),
  };
  writeDemo(DEMO_KEYS.finance, [created, ...all], "financial_entries");
  return created;
}

export async function updateFinancialEntry(
  entryId: string,
  patch: Partial<FinancialEntry>
): Promise<FinancialEntry> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("financial_entries")
      .update(patch)
      .eq("id", entryId)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as FinancialEntry;
  }
  const all = readDemo<FinancialEntry[]>(DEMO_KEYS.finance, []);
  let updated: FinancialEntry | null = null;
  const next = all.map((e) => {
    if (e.id === entryId) {
      updated = { ...e, ...patch };
      return updated;
    }
    return e;
  });
  if (!updated) throw new Error("Lançamento não encontrado.");
  writeDemo(DEMO_KEYS.finance, next, "financial_entries");
  return updated;
}

export async function markAllPendingPaidForRep(
  repId: string,
  paymentNote = "Pago via PIX"
): Promise<void> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { error } = await sb
      .from("financial_entries")
      .update({ status: "paid", paid_at: now, payment_note: paymentNote })
      .eq("rep_id", repId)
      .eq("status", "pending");
    if (error) throw new Error(error.message);
    return;
  }
  const all = readDemo<FinancialEntry[]>(DEMO_KEYS.finance, []);
  const next = all.map((e) =>
    e.rep_id === repId && e.status === "pending"
      ? { ...e, status: "paid" as const, paid_at: now, payment_note: paymentNote }
      : e
  );
  writeDemo(DEMO_KEYS.finance, next, "financial_entries");
}

export async function deleteFinancialEntry(entryId: string): Promise<void> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { error } = await sb.from("financial_entries").delete().eq("id", entryId);
    if (error) throw new Error(error.message);
    return;
  }
  const all = readDemo<FinancialEntry[]>(DEMO_KEYS.finance, []);
  writeDemo(
    DEMO_KEYS.finance,
    all.filter((e) => e.id !== entryId),
    "financial_entries"
  );
}

// ============================================================================
// SOUND ALERTS (Alertas Sonoros Remotos nos Tablets)
// ============================================================================
export async function fetchSoundAlerts(
  tenantId = DEFAULT_TENANT_ID,
  limit = 30
): Promise<SoundAlert[]> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb
      .from("sound_alerts")
      .select("*")
      .eq("tenant_id", tenantId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data || []) as SoundAlert[];
  }
  return readDemo<SoundAlert[]>(DEMO_KEYS.alerts, []).slice(0, limit);
}

export async function sendSoundAlert(payload: {
  tenant_id: string;
  target_rep_id: string | null;
  sender_id: string;
  sender_name: string;
  sound_type: SoundType;
  title: string;
  message: string;
  speak_tts: boolean;
}): Promise<SoundAlert> {
  const record = {
    ...payload,
    acknowledged_by: [] as string[],
  };

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data, error } = await sb.from("sound_alerts").insert(record).select("*").single();
    if (error) throw new Error(error.message);
    return data as SoundAlert;
  }

  const all = readDemo<SoundAlert[]>(DEMO_KEYS.alerts, []);
  const created: SoundAlert = {
    ...record,
    id: generateId(),
    created_at: new Date().toISOString(),
  };
  writeDemo(DEMO_KEYS.alerts, [created, ...all].slice(0, 50), "sound_alerts");
  return created;
}

export async function acknowledgeSoundAlert(
  alertId: string,
  repId: string
): Promise<void> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { data } = await sb
      .from("sound_alerts")
      .select("acknowledged_by")
      .eq("id", alertId)
      .maybeSingle();
    const list: string[] = Array.isArray(data?.acknowledged_by) ? data.acknowledged_by : [];
    if (!list.includes(repId)) {
      await sb
        .from("sound_alerts")
        .update({ acknowledged_by: [...list, repId] })
        .eq("id", alertId);
    }
    return;
  }

  const all = readDemo<SoundAlert[]>(DEMO_KEYS.alerts, []);
  const next = all.map((a) => {
    if (a.id !== alertId) return a;
    const list = Array.isArray(a.acknowledged_by) ? a.acknowledged_by : [];
    return list.includes(repId) ? a : { ...a, acknowledged_by: [...list, repId] };
  });
  writeDemo(DEMO_KEYS.alerts, next, "sound_alerts");
}

// ============================================================================
// REALTIME SUBSCRIPTION HELPER
// ============================================================================
export function subscribeRealtime(
  tenantId: string,
  handlers: {
    onUsersChange?: () => void;
    onVisitsChange?: () => void;
    onFinanceChange?: () => void;
    onNewSoundAlert?: (alert: SoundAlert) => void;
    onAlertsChange?: () => void;
  }
): () => void {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const channel = sb
      .channel(`volte-crm-${tenantId}-${Math.random().toString(36).slice(2, 7)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "crm_users", filter: `tenant_id=eq.${tenantId}` },
        () => handlers.onUsersChange?.()
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "visits", filter: `tenant_id=eq.${tenantId}` },
        () => handlers.onVisitsChange?.()
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "financial_entries",
          filter: `tenant_id=eq.${tenantId}`,
        },
        () => handlers.onFinanceChange?.()
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "sound_alerts",
          filter: `tenant_id=eq.${tenantId}`,
        },
        (payload) => {
          handlers.onNewSoundAlert?.(payload.new as SoundAlert);
          handlers.onAlertsChange?.();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "sound_alerts",
          filter: `tenant_id=eq.${tenantId}`,
        },
        () => handlers.onAlertsChange?.()
      )
      .subscribe();

    return () => {
      sb.removeChannel(channel);
    };
  }

  // Demo mode BroadcastChannel (syncs across browser tabs!)
  const bc = getDemoChannel();
  let lastSeenAlertId = readDemo<SoundAlert[]>(DEMO_KEYS.alerts, [])[0]?.id || null;

  const onMessage = (ev: MessageEvent) => {
    const table = ev.data?.table;
    if (table === "crm_users") handlers.onUsersChange?.();
    if (table === "visits") handlers.onVisitsChange?.();
    if (table === "financial_entries") handlers.onFinanceChange?.();
    if (table === "sound_alerts") {
      const latest = readDemo<SoundAlert[]>(DEMO_KEYS.alerts, [])[0];
      if (latest && latest.id !== lastSeenAlertId) {
        lastSeenAlertId = latest.id;
        handlers.onNewSoundAlert?.(latest);
      }
      handlers.onAlertsChange?.();
    }
  };

  if (bc) {
    bc.addEventListener("message", onMessage);
  }
  return () => {
    if (bc) {
      bc.removeEventListener("message", onMessage);
      bc.close();
    }
  };
}
