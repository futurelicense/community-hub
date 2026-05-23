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

export type PlatformEstateRow = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  address: string | null;
  created_at: string;
  member_count: number;
  manager_count: number;
  resident_count: number;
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
    };
  };
};

type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
