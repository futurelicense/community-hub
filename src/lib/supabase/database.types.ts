export type { Database, Json } from "./schema.generated";
export type MemberRole = "resident" | "guard" | "manager";
export type VisitorStatus = "pending" | "arrived" | "exited";
export type EntryDirection = "in" | "out";
export type EntryType = "visitor" | "delivery" | "artisan" | "resident";
export type TxnKind = "levy" | "topup" | "marketplace" | "artisan" | "delivery" | "transfer";
export type IncidentType = "incident" | "panic";
export type IncidentStatus = "open" | "acknowledged" | "resolved";
export type BookingStatus = "pending" | "accepted" | "in_progress" | "completed";

export type Profile = {
  id: string;
  full_name: string | null;
  phone: string | null;
  avatar_url: string | null;
  is_platform_admin?: boolean;
  created_at: string;
};

export type EstateStatus = "active" | "pending" | "suspended" | "archived";

export type PlatformEstateRow = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  address: string | null;
  status?: EstateStatus | string;
  created_at: string;
  member_count: number;
  manager_count: number;
  resident_count: number;
};

export type EstateModules = {
  marketplace: boolean;
  artisans: boolean;
  governance: boolean;
  discussions: boolean;
};

export type EstateBranding = {
  display_name?: string;
  logo_url?: string;
  favicon_url?: string;
  primary_color?: string;
  accent_color?: string;
  custom_domain?: string;
  support_email?: string;
  support_phone?: string;
  welcome_tagline?: string;
  hide_powered_by?: boolean;
};

export type PlatformOverviewStats = {
  estates_total: number;
  estates_active: number;
  estates_suspended?: number;
  members_active: number;
  residents: number;
  guards: number;
  managers: number;
  open_incidents: number;
  entries_24h: number;
  txn_volume_30d: number;
  levy_collected_30d?: number;
  open_tickets?: number;
  paystack_topups_24h?: number;
  audit_24h?: number;
  platform_admins: number;
};

export type PlatformLevyRow = {
  id: string;
  estate_id: string;
  name: string;
  amount: number;
  due_at: string | null;
  period: string | null;
  created_at: string;
  payment_count: number;
  collected: number;
};

export type PlatformPaystackRow = {
  reference: string;
  amount: number;
  created_at: string;
  member_id: string;
  member_name: string | null;
  member_email: string | null;
  estate_name: string;
  estate_id: string;
};

export type PlatformSupportTicketRow = {
  id: string;
  subject: string;
  description: string;
  status: "open" | "in_progress" | "resolved";
  priority: "low" | "normal" | "high";
  created_at: string;
  resolved_at: string | null;
  estate_id: string | null;
  estate_name: string | null;
  user_id: string | null;
  user_name: string | null;
  user_email: string | null;
};

export type PlatformEstateDetail = PlatformEstateRow & {
  modules?: EstateModules;
  branding?: EstateBranding;
  layout?: Record<string, unknown>;
  security_rules?: Record<string, unknown>;
  levy_config?: Record<string, unknown>;
};

export type PlatformMemberLedger = {
  balance: number;
  currency: string;
  transactions: { id: string; label: string; amount: number; kind: TxnKind; at: string }[];
};

export type BulkAddMembersResult = {
  added: number;
  invited: number;
  skipped: number;
  errors: { email?: string; error: string }[];
};

export type PlatformActivityRow = {
  kind: string;
  id: string;
  estate_id: string;
  estate_name: string;
  title: string;
  detail: string;
  at: string;
};

export type PlatformUserRow = {
  user_id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  is_platform_admin: boolean;
  created_at: string;
  membership_count: number;
};

export type PlatformUserDetail = {
  user: {
    id: string;
    full_name: string | null;
    phone: string | null;
    is_platform_admin: boolean;
    created_at: string;
    email: string | null;
  };
  memberships: {
    member_id: string;
    estate_id: string;
    estate_name: string;
    slug: string;
    role: MemberRole;
    status: string;
    unit_label: string | null;
    created_at: string;
    wallet_balance: number | null;
  }[];
};

export type PlatformIncidentRow = {
  id: string;
  estate_id: string;
  estate_name: string;
  incident_type: IncidentType;
  severity: string;
  title: string;
  description: string | null;
  location: string | null;
  status: IncidentStatus;
  created_at: string;
  reported_by_name: string | null;
};

export type PlatformEntryRow = {
  id: string;
  estate_id: string;
  estate_name: string;
  who: string;
  entry_type: EntryType;
  unit_label: string | null;
  direction: EntryDirection;
  code: string | null;
  at: string;
};

export type PlatformTransactionRow = {
  id: string;
  label: string;
  amount: number;
  kind: TxnKind;
  at: string;
  member_id: string;
  estate_id: string;
  estate_name: string;
  member_name: string | null;
  member_email: string | null;
};

export type PlatformInviteRow = {
  id: string;
  estate_id: string;
  estate_name: string;
  slug: string;
  code: string;
  role: MemberRole;
  max_uses: number;
  uses_count: number;
  expires_at: string | null;
  created_at: string;
};

export type PlatformAdminRow = {
  user_id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
};

export type PlatformAuditRow = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  estate_id: string | null;
  estate_name?: string | null;
  meta: Record<string, unknown>;
  created_at: string;
  actor_name: string | null;
  actor_email: string | null;
};

export type PlatformMemberRow = {
  member_id: string;
  estate_id: string;
  user_id: string;
  role: MemberRole;
  status: string;
  unit_label: string | null;
  created_at: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
};

export type Estate = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  address: string | null;
  layout: Record<string, unknown>;
  security_rules: Record<string, unknown>;
  levy_config: Record<string, unknown>;
  branding?: EstateBranding;
  modules?: EstateModules;
  status?: EstateStatus;
  center_latitude?: number | null;
  center_longitude?: number | null;
  geofence_radius_m?: number;
  timezone?: string;
  riders_enabled?: boolean;
  rider_call_in_enabled?: boolean;
  rider_max_trip_minutes?: number;
  rider_hours_start?: string;
  rider_hours_end?: string;
  created_at: string;
};

export type EstateMember = {
  id: string;
  estate_id: string;
  user_id: string;
  role: MemberRole;
  unit_label: string | null;
  household: Record<string, unknown>;
  status: string;
  created_at: string;
  estates?: Estate;
};

export type Visitor = {
  id: string;
  estate_id: string;
  host_member_id: string;
  name: string;
  phone: string;
  vehicle: string | null;
  code: string;
  exit_code: string | null;
  valid_from: string;
  valid_to: string;
  status: VisitorStatus;
  created_at: string;
  host_unit?: string | null;
};

export type EntryLog = {
  id: string;
  estate_id: string;
  visitor_id: string | null;
  who: string;
  entry_type: EntryType;
  unit_label: string | null;
  direction: EntryDirection;
  code: string | null;
  verified_by: string | null;
  at: string;
};

export type WalletAccount = {
  id: string;
  estate_id: string;
  member_id: string;
  balance: number;
  currency: string;
  created_at: string;
};

export type WalletTransaction = {
  id: string;
  wallet_id: string;
  label: string;
  amount: number;
  kind: TxnKind;
  reference_id: string | null;
  at: string;
};

export type Levy = {
  id: string;
  estate_id: string;
  name: string;
  amount: number;
  due_at: string | null;
  period: string | null;
  created_at: string;
};

export type Product = {
  id: string;
  vendor_id: string;
  name: string;
  price: number;
  category: string;
  emoji: string;
  unit: string;
  vendors?: { name: string };
};

export type CartItemRow = {
  id: string;
  member_id: string;
  product_id: string;
  qty: number;
  products?: Product;
};

export type Artisan = {
  id: string;
  estate_id: string | null;
  name: string;
  category: string;
  vertical?: string;
  rating: number;
  jobs_count: number;
  rate_from: number;
  eta: string | null;
  distance: string | null;
  verified: boolean;
  emergency: boolean;
  emoji: string;
};

export type ArtisanBooking = {
  id: string;
  estate_id: string;
  member_id: string;
  artisan_id: string;
  description: string | null;
  scheduled_for: string;
  status: BookingStatus;
  created_at: string;
  artisans?: Artisan;
};
