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

export type EstateStatus = "active" | "suspended" | "archived";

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

export type Database = {
  public: {
    Tables: {
      profiles: { Row: Profile; Insert: Partial<Profile>; Update: Partial<Profile> };
      estates: { Row: Estate; Insert: Partial<Estate>; Update: Partial<Estate> };
      estate_members: { Row: EstateMember; Insert: Partial<EstateMember>; Update: Partial<EstateMember> };
      visitors: { Row: Visitor; Insert: Partial<Visitor>; Update: Partial<Visitor> };
      entry_logs: { Row: EntryLog; Insert: Partial<EntryLog>; Update: Partial<EntryLog> };
      wallet_accounts: { Row: WalletAccount; Insert: Partial<WalletAccount>; Update: Partial<WalletAccount> };
      wallet_transactions: { Row: WalletTransaction; Insert: Partial<WalletTransaction>; Update: Partial<WalletTransaction> };
      levies: { Row: Levy; Insert: Partial<Levy>; Update: Partial<Levy> };
      levy_payments: { Row: { id: string; levy_id: string; member_id: string; paid_at: string }; Insert: object; Update: object };
      products: { Row: Product; Insert: Partial<Product>; Update: Partial<Product> };
      cart_items: { Row: CartItemRow; Insert: Partial<CartItemRow>; Update: Partial<CartItemRow> };
      artisans: { Row: Artisan; Insert: Partial<Artisan>; Update: Partial<Artisan> };
      artisan_bookings: { Row: ArtisanBooking; Insert: Partial<ArtisanBooking>; Update: Partial<ArtisanBooking> };
      governance_roles: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
      governance_assignments: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
      estate_meetings: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
      meeting_agenda_items: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
      meeting_minutes: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
      meeting_action_items: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
      committee_channels: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
      committee_messages: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
      estate_notifications: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
      complaints: { Row: Record<string, unknown>; Insert: Record<string, unknown>; Update: Record<string, unknown> };
    };
    Functions: {
      verify_visitor_code: { Args: { p_code: string }; Returns: Json };
      wallet_topup: { Args: { p_amount: number }; Returns: Json };
      wallet_pay_levy: { Args: { p_levy_id: string }; Returns: Json };
      checkout_cart: { Args: Record<string, never>; Returns: Json };
      create_estate_with_manager: {
        Args: {
          p_name: string;
          p_slug: string;
          p_city?: string;
          p_address?: string;
          p_layout?: Record<string, unknown>;
          p_security_rules?: Record<string, unknown>;
          p_levy_config?: Record<string, unknown>;
        };
        Returns: string;
      };
      join_estate: {
        Args: {
          p_slug: string;
          p_unit_label: string;
          p_household?: Record<string, unknown>;
          p_role?: MemberRole;
          p_invite_code?: string | null;
        };
        Returns: string;
      };
      log_gate_entry: {
        Args: {
          p_who: string;
          p_unit_label: string;
          p_entry_type?: EntryType;
          p_direction?: EntryDirection;
        };
        Returns: string;
      };
      estate_levy_collection_summary: { Args: Record<string, never>; Returns: Json };
      platform_list_estates: { Args: Record<string, never>; Returns: Json };
      platform_list_members: { Args: { p_estate_id: string }; Returns: Json };
      platform_update_member: {
        Args: {
          p_member_id: string;
          p_role?: MemberRole;
          p_status?: string;
          p_unit_label?: string;
        };
        Returns: Json;
      };
      platform_add_member: {
        Args: { p_estate_id: string; p_email: string; p_role: MemberRole; p_unit_label?: string };
        Returns: Json;
      };
      platform_appoint_manager: {
        Args: { p_estate_id: string; p_email: string; p_unit_label?: string };
        Returns: Json;
      };
      platform_set_admin: { Args: { p_email: string; p_grant?: boolean }; Returns: Json };
      platform_overview_stats: { Args: Record<string, never>; Returns: Json };
      platform_recent_activity: { Args: { p_limit?: number }; Returns: Json };
      platform_search_users: { Args: { p_query: string; p_limit?: number }; Returns: Json };
      platform_get_user: { Args: { p_user_id: string }; Returns: Json };
      platform_list_incidents: { Args: { p_status?: IncidentStatus; p_limit?: number }; Returns: Json };
      platform_list_entry_logs: {
        Args: { p_query?: string; p_estate_id?: string; p_limit?: number };
        Returns: Json;
      };
      platform_list_transactions: { Args: { p_estate_id?: string; p_limit?: number }; Returns: Json };
      platform_create_estate: {
        Args: { p_name: string; p_slug: string; p_city?: string; p_address?: string | null };
        Returns: Json;
      };
      platform_update_estate: {
        Args: { p_estate_id: string; p_name?: string; p_city?: string; p_address?: string };
        Returns: Json;
      };
      platform_set_estate_status: {
        Args: { p_estate_id: string; p_status: EstateStatus };
        Returns: Json;
      };
      platform_list_invites: { Args: { p_estate_id?: string }; Returns: Json };
      platform_create_invite: {
        Args: {
          p_estate_id: string;
          p_code: string;
          p_role?: MemberRole;
          p_max_uses?: number;
          p_expires_days?: number | null;
        };
        Returns: Json;
      };
      platform_list_admins: { Args: Record<string, never>; Returns: Json };
      platform_list_audit: { Args: { p_limit?: number }; Returns: Json };
      platform_wallet_adjust: { Args: { p_member_id: string; p_amount: number; p_reason: string }; Returns: Json };
      platform_acknowledge_incident: { Args: { p_incident_id: string }; Returns: undefined };
      create_estate_invite: {
        Args: { p_code: string; p_role?: MemberRole; p_max_uses?: number; p_expires_days?: number | null };
        Returns: string;
      };
      report_security_incident: {
        Args: {
          p_incident_type: IncidentType;
          p_title: string;
          p_description?: string | null;
          p_location?: string | null;
        };
        Returns: string;
      };
      acknowledge_incident: { Args: { p_incident_id: string }; Returns: undefined };
      wallet_send: {
        Args: { p_to_member_id: string; p_amount: number; p_note?: string | null };
        Returns: Json;
      };
      wallet_topup_paystack: { Args: { p_reference: string; p_amount: number }; Returns: Json };
      seed_default_governance_roles: { Args: Record<string, never>; Returns: number };
      list_estate_members_for_governance: { Args: Record<string, never>; Returns: Json };
      create_complaint_routed: {
        Args: { p_title: string; p_description: string; p_category?: string };
        Returns: string;
      };
      update_complaint_status: { Args: { p_complaint_id: string; p_status: string }; Returns: undefined };
      list_my_notifications: { Args: { p_limit?: number }; Returns: Json };
      mark_notifications_read: { Args: { p_ids?: string[] | null }; Returns: number };
      unread_notification_count: { Args: Record<string, never>; Returns: number };
      process_meeting_reminders: { Args: Record<string, never>; Returns: Json };
    };
  };
};

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
