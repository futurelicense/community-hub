// Generated from the migrated public schema. Run scripts/generate-database-types.py to refresh.
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
export type Database = {
  public: {
    Tables: {
      artisan_bookings: {
        Row: {
          id: string;
          estate_id: string;
          member_id: string;
          artisan_id: string;
          description: string | null;
          scheduled_for: string;
          status: "pending" | "accepted" | "in_progress" | "completed";
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          member_id: string;
          artisan_id: string;
          description?: string | null;
          scheduled_for: string;
          status?: "pending" | "accepted" | "in_progress" | "completed";
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          member_id?: string;
          artisan_id?: string;
          description?: string | null;
          scheduled_for?: string;
          status?: "pending" | "accepted" | "in_progress" | "completed";
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artisan_bookings_artisan_id_fkey";
            columns: ["artisan_id"];
            referencedRelation: "artisans";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "artisan_bookings_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "artisan_bookings_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      artisans: {
        Row: {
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
          emoji: string | null;
          created_at: string;
          vertical: string;
        };
        Insert: {
          id?: string;
          estate_id?: string | null;
          name: string;
          category: string;
          rating?: number;
          jobs_count?: number;
          rate_from: number;
          eta?: string | null;
          distance?: string | null;
          verified?: boolean;
          emergency?: boolean;
          emoji?: string | null;
          created_at?: string;
          vertical?: string;
        };
        Update: {
          id?: string;
          estate_id?: string | null;
          name?: string;
          category?: string;
          rating?: number;
          jobs_count?: number;
          rate_from?: number;
          eta?: string | null;
          distance?: string | null;
          verified?: boolean;
          emergency?: boolean;
          emoji?: string | null;
          created_at?: string;
          vertical?: string;
        };
        Relationships: [
          {
            foreignKeyName: "artisans_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      cart_items: {
        Row: {
          id: string;
          member_id: string;
          product_id: string;
          qty: number;
        };
        Insert: {
          id?: string;
          member_id: string;
          product_id: string;
          qty?: number;
        };
        Update: {
          id?: string;
          member_id?: string;
          product_id?: string;
          qty?: number;
        };
        Relationships: [
          {
            foreignKeyName: "cart_items_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "cart_items_product_id_fkey";
            columns: ["product_id"];
            referencedRelation: "products";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      committee_channels: {
        Row: {
          id: string;
          estate_id: string;
          governance_role_id: string | null;
          name: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          governance_role_id?: string | null;
          name: string;
          description?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          governance_role_id?: string | null;
          name?: string;
          description?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "committee_channels_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "committee_channels_governance_role_id_fkey";
            columns: ["governance_role_id"];
            referencedRelation: "governance_roles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      committee_messages: {
        Row: {
          id: string;
          channel_id: string;
          member_id: string;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          channel_id: string;
          member_id: string;
          body: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          channel_id?: string;
          member_id?: string;
          body?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "committee_messages_channel_id_fkey";
            columns: ["channel_id"];
            referencedRelation: "committee_channels";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "committee_messages_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      complaints: {
        Row: {
          id: string;
          estate_id: string;
          member_id: string;
          title: string;
          description: string;
          category: string;
          status: "open" | "in_progress" | "resolved";
          created_at: string;
          resolved_at: string | null;
          assigned_governance_role_id: string | null;
          assigned_member_id: string | null;
          routed_at: string | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          member_id: string;
          title: string;
          description: string;
          category?: string;
          status?: "open" | "in_progress" | "resolved";
          created_at?: string;
          resolved_at?: string | null;
          assigned_governance_role_id?: string | null;
          assigned_member_id?: string | null;
          routed_at?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          member_id?: string;
          title?: string;
          description?: string;
          category?: string;
          status?: "open" | "in_progress" | "resolved";
          created_at?: string;
          resolved_at?: string | null;
          assigned_governance_role_id?: string | null;
          assigned_member_id?: string | null;
          routed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "complaints_assigned_governance_role_id_fkey";
            columns: ["assigned_governance_role_id"];
            referencedRelation: "governance_roles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "complaints_assigned_member_id_fkey";
            columns: ["assigned_member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "complaints_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "complaints_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      discussion_channels: {
        Row: {
          id: string;
          estate_id: string;
          kind: "announcements" | "general" | "topic";
          name: string;
          description: string | null;
          post_policy: "managers_only" | "all_members";
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          kind?: "announcements" | "general" | "topic";
          name: string;
          description?: string | null;
          post_policy?: "managers_only" | "all_members";
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          kind?: "announcements" | "general" | "topic";
          name?: string;
          description?: string | null;
          post_policy?: "managers_only" | "all_members";
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "discussion_channels_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      discussion_messages: {
        Row: {
          id: string;
          channel_id: string;
          member_id: string;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          channel_id: string;
          member_id: string;
          body: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          channel_id?: string;
          member_id?: string;
          body?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "discussion_messages_channel_id_fkey";
            columns: ["channel_id"];
            referencedRelation: "discussion_channels";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "discussion_messages_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      entry_logs: {
        Row: {
          id: string;
          estate_id: string;
          visitor_id: string | null;
          who: string;
          entry_type: "visitor" | "delivery" | "artisan" | "resident" | "rider";
          unit_label: string | null;
          direction: "in" | "out";
          code: string | null;
          verified_by: string | null;
          at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          visitor_id?: string | null;
          who: string;
          entry_type?: "visitor" | "delivery" | "artisan" | "resident" | "rider";
          unit_label?: string | null;
          direction: "in" | "out";
          code?: string | null;
          verified_by?: string | null;
          at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          visitor_id?: string | null;
          who?: string;
          entry_type?: "visitor" | "delivery" | "artisan" | "resident" | "rider";
          unit_label?: string | null;
          direction?: "in" | "out";
          code?: string | null;
          verified_by?: string | null;
          at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "entry_logs_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "entry_logs_verified_by_fkey";
            columns: ["verified_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "entry_logs_visitor_id_fkey";
            columns: ["visitor_id"];
            referencedRelation: "visitors";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      estate_invites: {
        Row: {
          id: string;
          estate_id: string;
          code: string;
          role: "resident" | "guard" | "manager";
          max_uses: number;
          uses_count: number;
          expires_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          code: string;
          role?: "resident" | "guard" | "manager";
          max_uses?: number;
          uses_count?: number;
          expires_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          code?: string;
          role?: "resident" | "guard" | "manager";
          max_uses?: number;
          uses_count?: number;
          expires_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "estate_invites_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      estate_meetings: {
        Row: {
          id: string;
          estate_id: string;
          governance_role_id: string | null;
          title: string;
          cadence: "weekly" | "monthly" | "quarterly" | "one_off";
          scheduled_at: string;
          duration_minutes: number;
          location: string | null;
          meeting_link: string | null;
          status: "scheduled" | "in_progress" | "completed" | "cancelled";
          agenda_notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
          remind_24h: boolean;
          remind_1h: boolean;
          transcript_text: string;
          transcript_status: "none" | "processing" | "draft" | "published";
          audio_storage_path: string | null;
          recording_disclosed: boolean;
          transcription_job_id: string | null;
          transcription_started_at: string | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          governance_role_id?: string | null;
          title: string;
          cadence?: "weekly" | "monthly" | "quarterly" | "one_off";
          scheduled_at: string;
          duration_minutes?: number;
          location?: string | null;
          meeting_link?: string | null;
          status?: "scheduled" | "in_progress" | "completed" | "cancelled";
          agenda_notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          remind_24h?: boolean;
          remind_1h?: boolean;
          transcript_text?: string;
          transcript_status?: "none" | "processing" | "draft" | "published";
          audio_storage_path?: string | null;
          recording_disclosed?: boolean;
          transcription_job_id?: string | null;
          transcription_started_at?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          governance_role_id?: string | null;
          title?: string;
          cadence?: "weekly" | "monthly" | "quarterly" | "one_off";
          scheduled_at?: string;
          duration_minutes?: number;
          location?: string | null;
          meeting_link?: string | null;
          status?: "scheduled" | "in_progress" | "completed" | "cancelled";
          agenda_notes?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
          remind_24h?: boolean;
          remind_1h?: boolean;
          transcript_text?: string;
          transcript_status?: "none" | "processing" | "draft" | "published";
          audio_storage_path?: string | null;
          recording_disclosed?: boolean;
          transcription_job_id?: string | null;
          transcription_started_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "estate_meetings_created_by_fkey";
            columns: ["created_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "estate_meetings_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "estate_meetings_governance_role_id_fkey";
            columns: ["governance_role_id"];
            referencedRelation: "governance_roles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      estate_member_invitations: {
        Row: {
          id: string;
          estate_id: string;
          email: string;
          role: "resident" | "guard" | "manager";
          unit_label: string;
          status: string;
          created_by: string | null;
          accepted_by: string | null;
          created_at: string;
          accepted_at: string | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          email: string;
          role: "resident" | "guard" | "manager";
          unit_label?: string;
          status?: string;
          created_by?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          accepted_at?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          email?: string;
          role?: "resident" | "guard" | "manager";
          unit_label?: string;
          status?: string;
          created_by?: string | null;
          accepted_by?: string | null;
          created_at?: string;
          accepted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "estate_member_invitations_accepted_by_fkey";
            columns: ["accepted_by"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "estate_member_invitations_created_by_fkey";
            columns: ["created_by"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "estate_member_invitations_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      estate_members: {
        Row: {
          id: string;
          estate_id: string;
          user_id: string;
          role: "resident" | "guard" | "manager";
          unit_label: string | null;
          household: Json | null;
          status: string;
          created_at: string;
          service_active_until: string | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          user_id: string;
          role: "resident" | "guard" | "manager";
          unit_label?: string | null;
          household?: Json | null;
          status?: string;
          created_at?: string;
          service_active_until?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          user_id?: string;
          role?: "resident" | "guard" | "manager";
          unit_label?: string | null;
          household?: Json | null;
          status?: string;
          created_at?: string;
          service_active_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "estate_members_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "estate_members_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      estate_notifications: {
        Row: {
          id: string;
          estate_id: string;
          member_id: string;
          kind:
            | "meeting_scheduled"
            | "meeting_reminder_24h"
            | "meeting_reminder_1h"
            | "complaint_routed"
            | "complaint_assigned"
            | "security_alert"
            | "rider_update";
          title: string;
          body: string;
          link: string | null;
          meta: Json;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          member_id: string;
          kind:
            | "meeting_scheduled"
            | "meeting_reminder_24h"
            | "meeting_reminder_1h"
            | "complaint_routed"
            | "complaint_assigned"
            | "security_alert"
            | "rider_update";
          title: string;
          body: string;
          link?: string | null;
          meta?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          member_id?: string;
          kind?:
            | "meeting_scheduled"
            | "meeting_reminder_24h"
            | "meeting_reminder_1h"
            | "complaint_routed"
            | "complaint_assigned"
            | "security_alert"
            | "rider_update";
          title?: string;
          body?: string;
          link?: string | null;
          meta?: Json;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "estate_notifications_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "estate_notifications_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      estate_riders: {
        Row: {
          id: string;
          estate_id: string;
          tag_number: string;
          full_name: string;
          phone: string;
          bike_plate: string;
          bike_description: string | null;
          id_number: string | null;
          guarantor_name: string | null;
          guarantor_phone: string | null;
          notes: string | null;
          photo_path: string | null;
          sticker_code: string;
          status: string;
          status_reason: string | null;
          expires_on: string;
          consent_at: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          tag_number: string;
          full_name: string;
          phone: string;
          bike_plate: string;
          bike_description?: string | null;
          id_number?: string | null;
          guarantor_name?: string | null;
          guarantor_phone?: string | null;
          notes?: string | null;
          photo_path?: string | null;
          sticker_code: string;
          status?: string;
          status_reason?: string | null;
          expires_on?: string;
          consent_at?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          tag_number?: string;
          full_name?: string;
          phone?: string;
          bike_plate?: string;
          bike_description?: string | null;
          id_number?: string | null;
          guarantor_name?: string | null;
          guarantor_phone?: string | null;
          notes?: string | null;
          photo_path?: string | null;
          sticker_code?: string;
          status?: string;
          status_reason?: string | null;
          expires_on?: string;
          consent_at?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "estate_riders_created_by_fkey";
            columns: ["created_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "estate_riders_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      estate_units: {
        Row: {
          id: string;
          estate_id: string;
          block: string | null;
          label: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          block?: string | null;
          label: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          block?: string | null;
          label?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "estate_units_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      estates: {
        Row: {
          id: string;
          name: string;
          slug: string;
          city: string | null;
          address: string | null;
          layout: Json | null;
          security_rules: Json | null;
          levy_config: Json | null;
          created_at: string;
          status: "active" | "suspended" | "archived" | "pending";
          branding: Json;
          modules: Json;
          center_latitude: number | null;
          center_longitude: number | null;
          geofence_radius_m: number;
          vehicle_stickers_enabled: boolean;
          vehicle_sticker_resident_quota: number;
          timezone: string;
          riders_enabled: boolean;
          rider_call_in_enabled: boolean;
          rider_max_trip_minutes: number;
          rider_hours_start: string;
          rider_hours_end: string;
          delivery_max_minutes: number;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          city?: string | null;
          address?: string | null;
          layout?: Json | null;
          security_rules?: Json | null;
          levy_config?: Json | null;
          created_at?: string;
          status?: "active" | "suspended" | "archived" | "pending";
          branding?: Json;
          modules?: Json;
          center_latitude?: number | null;
          center_longitude?: number | null;
          geofence_radius_m?: number;
          vehicle_stickers_enabled?: boolean;
          vehicle_sticker_resident_quota?: number;
          timezone?: string;
          riders_enabled?: boolean;
          rider_call_in_enabled?: boolean;
          rider_max_trip_minutes?: number;
          rider_hours_start?: string;
          rider_hours_end?: string;
          delivery_max_minutes?: number;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          city?: string | null;
          address?: string | null;
          layout?: Json | null;
          security_rules?: Json | null;
          levy_config?: Json | null;
          created_at?: string;
          status?: "active" | "suspended" | "archived" | "pending";
          branding?: Json;
          modules?: Json;
          center_latitude?: number | null;
          center_longitude?: number | null;
          geofence_radius_m?: number;
          vehicle_stickers_enabled?: boolean;
          vehicle_sticker_resident_quota?: number;
          timezone?: string;
          riders_enabled?: boolean;
          rider_call_in_enabled?: boolean;
          rider_max_trip_minutes?: number;
          rider_hours_start?: string;
          rider_hours_end?: string;
          delivery_max_minutes?: number;
        };
        Relationships: [];
      };
      gate_deliveries: {
        Row: {
          id: string;
          estate_id: string;
          member_id: string | null;
          unit_label: string;
          rider_id: string | null;
          rider_name: string;
          rider_phone: string;
          plate: string | null;
          company: string | null;
          status: string;
          entered_at: string;
          due_at: string;
          exited_at: string | null;
          entry_by: string | null;
          exit_by: string | null;
          overdue_alerted_at: string | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          member_id?: string | null;
          unit_label: string;
          rider_id?: string | null;
          rider_name: string;
          rider_phone: string;
          plate?: string | null;
          company?: string | null;
          status?: string;
          entered_at?: string;
          due_at: string;
          exited_at?: string | null;
          entry_by?: string | null;
          exit_by?: string | null;
          overdue_alerted_at?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          member_id?: string | null;
          unit_label?: string;
          rider_id?: string | null;
          rider_name?: string;
          rider_phone?: string;
          plate?: string | null;
          company?: string | null;
          status?: string;
          entered_at?: string;
          due_at?: string;
          exited_at?: string | null;
          entry_by?: string | null;
          exit_by?: string | null;
          overdue_alerted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "gate_deliveries_entry_by_fkey";
            columns: ["entry_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "gate_deliveries_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "gate_deliveries_exit_by_fkey";
            columns: ["exit_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "gate_deliveries_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "gate_deliveries_rider_id_fkey";
            columns: ["rider_id"];
            referencedRelation: "estate_riders";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      governance_assignments: {
        Row: {
          id: string;
          governance_role_id: string;
          member_id: string;
          assigned_by: string | null;
          active: boolean;
          assigned_at: string;
        };
        Insert: {
          id?: string;
          governance_role_id: string;
          member_id: string;
          assigned_by?: string | null;
          active?: boolean;
          assigned_at?: string;
        };
        Update: {
          id?: string;
          governance_role_id?: string;
          member_id?: string;
          assigned_by?: string | null;
          active?: boolean;
          assigned_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "governance_assignments_assigned_by_fkey";
            columns: ["assigned_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "governance_assignments_governance_role_id_fkey";
            columns: ["governance_role_id"];
            referencedRelation: "governance_roles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "governance_assignments_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      governance_roles: {
        Row: {
          id: string;
          estate_id: string;
          title: string;
          role_key: string;
          scope: "estate" | "block" | "finance" | "security" | "maintenance";
          block_label: string | null;
          description: string | null;
          can_manage_meetings: boolean;
          can_manage_roles: boolean;
          can_moderate_chat: boolean;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          title: string;
          role_key: string;
          scope?: "estate" | "block" | "finance" | "security" | "maintenance";
          block_label?: string | null;
          description?: string | null;
          can_manage_meetings?: boolean;
          can_manage_roles?: boolean;
          can_moderate_chat?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          title?: string;
          role_key?: string;
          scope?: "estate" | "block" | "finance" | "security" | "maintenance";
          block_label?: string | null;
          description?: string | null;
          can_manage_meetings?: boolean;
          can_manage_roles?: boolean;
          can_moderate_chat?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "governance_roles_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      levies: {
        Row: {
          id: string;
          estate_id: string;
          name: string;
          amount: number;
          due_at: string | null;
          period: string | null;
          created_at: string;
          grace_days: number;
          service_valid_until: string | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          name: string;
          amount: number;
          due_at?: string | null;
          period?: string | null;
          created_at?: string;
          grace_days?: number;
          service_valid_until?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          name?: string;
          amount?: number;
          due_at?: string | null;
          period?: string | null;
          created_at?: string;
          grace_days?: number;
          service_valid_until?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "levies_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      levy_payments: {
        Row: {
          id: string;
          levy_id: string;
          member_id: string;
          transaction_id: string | null;
          paid_at: string;
          reconciliation_status: "unmatched" | "matched" | "disputed" | "written_off";
          reconciled_at: string | null;
          reconciled_by: string | null;
          reconciliation_note: string;
        };
        Insert: {
          id?: string;
          levy_id: string;
          member_id: string;
          transaction_id?: string | null;
          paid_at?: string;
          reconciliation_status?: "unmatched" | "matched" | "disputed" | "written_off";
          reconciled_at?: string | null;
          reconciled_by?: string | null;
          reconciliation_note?: string;
        };
        Update: {
          id?: string;
          levy_id?: string;
          member_id?: string;
          transaction_id?: string | null;
          paid_at?: string;
          reconciliation_status?: "unmatched" | "matched" | "disputed" | "written_off";
          reconciled_at?: string | null;
          reconciled_by?: string | null;
          reconciliation_note?: string;
        };
        Relationships: [
          {
            foreignKeyName: "levy_payments_levy_id_fkey";
            columns: ["levy_id"];
            referencedRelation: "levies";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "levy_payments_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "levy_payments_reconciled_by_fkey";
            columns: ["reconciled_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "levy_payments_transaction_id_fkey";
            columns: ["transaction_id"];
            referencedRelation: "wallet_transactions";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      meeting_action_items: {
        Row: {
          id: string;
          meeting_id: string;
          estate_id: string;
          title: string;
          description: string | null;
          assignee_member_id: string | null;
          governance_role_id: string | null;
          due_at: string | null;
          status: "open" | "in_progress" | "done" | "cancelled";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          meeting_id: string;
          estate_id: string;
          title: string;
          description?: string | null;
          assignee_member_id?: string | null;
          governance_role_id?: string | null;
          due_at?: string | null;
          status?: "open" | "in_progress" | "done" | "cancelled";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          meeting_id?: string;
          estate_id?: string;
          title?: string;
          description?: string | null;
          assignee_member_id?: string | null;
          governance_role_id?: string | null;
          due_at?: string | null;
          status?: "open" | "in_progress" | "done" | "cancelled";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meeting_action_items_assignee_member_id_fkey";
            columns: ["assignee_member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "meeting_action_items_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "meeting_action_items_governance_role_id_fkey";
            columns: ["governance_role_id"];
            referencedRelation: "governance_roles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "meeting_action_items_meeting_id_fkey";
            columns: ["meeting_id"];
            referencedRelation: "estate_meetings";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      meeting_agenda_items: {
        Row: {
          id: string;
          meeting_id: string;
          sort_order: number;
          title: string;
          description: string | null;
          presenter_member_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          meeting_id: string;
          sort_order?: number;
          title: string;
          description?: string | null;
          presenter_member_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          meeting_id?: string;
          sort_order?: number;
          title?: string;
          description?: string | null;
          presenter_member_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meeting_agenda_items_meeting_id_fkey";
            columns: ["meeting_id"];
            referencedRelation: "estate_meetings";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "meeting_agenda_items_presenter_member_id_fkey";
            columns: ["presenter_member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      meeting_minutes: {
        Row: {
          id: string;
          meeting_id: string;
          content: string;
          published_at: string | null;
          published_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          meeting_id: string;
          content?: string;
          published_at?: string | null;
          published_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          meeting_id?: string;
          content?: string;
          published_at?: string | null;
          published_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meeting_minutes_meeting_id_fkey";
            columns: ["meeting_id"];
            referencedRelation: "estate_meetings";
            referencedColumns: ["id"];
            isOneToOne: true;
          },
          {
            foreignKeyName: "meeting_minutes_published_by_fkey";
            columns: ["published_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      meeting_reminder_sent: {
        Row: {
          id: string;
          meeting_id: string;
          reminder_type: string;
          sent_at: string;
        };
        Insert: {
          id?: string;
          meeting_id: string;
          reminder_type: string;
          sent_at?: string;
        };
        Update: {
          id?: string;
          meeting_id?: string;
          reminder_type?: string;
          sent_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meeting_reminder_sent_meeting_id_fkey";
            columns: ["meeting_id"];
            referencedRelation: "estate_meetings";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      member_location_latest: {
        Row: {
          member_id: string;
          estate_id: string;
          latitude: number;
          longitude: number;
          accuracy_m: number | null;
          recorded_at: string;
          updated_at: string;
        };
        Insert: {
          member_id: string;
          estate_id: string;
          latitude: number;
          longitude: number;
          accuracy_m?: number | null;
          recorded_at?: string;
          updated_at?: string;
        };
        Update: {
          member_id?: string;
          estate_id?: string;
          latitude?: number;
          longitude?: number;
          accuracy_m?: number | null;
          recorded_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "member_location_latest_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "member_location_latest_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: true;
          },
        ];
      };
      order_items: {
        Row: {
          order_id: string;
          product_id: string;
          qty: number;
          unit_price: number;
        };
        Insert: {
          order_id: string;
          product_id: string;
          qty: number;
          unit_price: number;
        };
        Update: {
          order_id?: string;
          product_id?: string;
          qty?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            referencedRelation: "orders";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "order_items_product_id_fkey";
            columns: ["product_id"];
            referencedRelation: "products";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      orders: {
        Row: {
          id: string;
          estate_id: string;
          member_id: string;
          status: string;
          total: number;
          created_at: string;
          source: string;
          external_order_id: string | null;
          label: string | null;
          metadata: Json;
        };
        Insert: {
          id?: string;
          estate_id: string;
          member_id: string;
          status?: string;
          total: number;
          created_at?: string;
          source?: string;
          external_order_id?: string | null;
          label?: string | null;
          metadata?: Json;
        };
        Update: {
          id?: string;
          estate_id?: string;
          member_id?: string;
          status?: string;
          total?: number;
          created_at?: string;
          source?: string;
          external_order_id?: string | null;
          label?: string | null;
          metadata?: Json;
        };
        Relationships: [
          {
            foreignKeyName: "orders_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "orders_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      paystack_topup_references: {
        Row: {
          reference: string;
          member_id: string;
          amount: number;
          created_at: string;
        };
        Insert: {
          reference: string;
          member_id: string;
          amount: number;
          created_at?: string;
        };
        Update: {
          reference?: string;
          member_id?: string;
          amount?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "paystack_topup_references_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      platform_audit_log: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          estate_id: string | null;
          meta: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          estate_id?: string | null;
          meta?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_id?: string | null;
          action?: string;
          entity_type?: string;
          entity_id?: string | null;
          estate_id?: string | null;
          meta?: Json;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "platform_audit_log_actor_id_fkey";
            columns: ["actor_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "platform_audit_log_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      products: {
        Row: {
          id: string;
          vendor_id: string;
          name: string;
          price: number;
          category: string;
          emoji: string | null;
          unit: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          vendor_id: string;
          name: string;
          price: number;
          category: string;
          emoji?: string | null;
          unit?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          vendor_id?: string;
          name?: string;
          price?: number;
          category?: string;
          emoji?: string | null;
          unit?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_vendor_id_fkey";
            columns: ["vendor_id"];
            referencedRelation: "vendors";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          avatar_url: string | null;
          created_at: string;
          is_platform_admin: boolean;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          is_platform_admin?: boolean;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          phone?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          is_platform_admin?: boolean;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          id: string;
          user_id: string;
          token: string;
          platform: string;
          created_at: string;
          last_seen_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          token: string;
          platform?: string;
          created_at?: string;
          last_seen_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          token?: string;
          platform?: string;
          created_at?: string;
          last_seen_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      rider_requests: {
        Row: {
          id: string;
          estate_id: string;
          member_id: string;
          rider_id: string | null;
          source: string;
          status: string;
          asked_by: string | null;
          created_at: string;
          expires_at: string;
          decided_at: string | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          member_id: string;
          rider_id?: string | null;
          source: string;
          status: string;
          asked_by?: string | null;
          created_at?: string;
          expires_at: string;
          decided_at?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          member_id?: string;
          rider_id?: string | null;
          source?: string;
          status?: string;
          asked_by?: string | null;
          created_at?: string;
          expires_at?: string;
          decided_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "rider_requests_asked_by_fkey";
            columns: ["asked_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "rider_requests_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "rider_requests_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "rider_requests_rider_id_fkey";
            columns: ["rider_id"];
            referencedRelation: "estate_riders";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      rider_trips: {
        Row: {
          id: string;
          estate_id: string;
          rider_id: string;
          member_id: string | null;
          request_id: string | null;
          mode: string;
          status: string;
          entered_at: string;
          due_at: string;
          exited_at: string | null;
          entry_by: string | null;
          exit_by: string | null;
          overdue_alerted_at: string | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          rider_id: string;
          member_id?: string | null;
          request_id?: string | null;
          mode: string;
          status?: string;
          entered_at?: string;
          due_at: string;
          exited_at?: string | null;
          entry_by?: string | null;
          exit_by?: string | null;
          overdue_alerted_at?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          rider_id?: string;
          member_id?: string | null;
          request_id?: string | null;
          mode?: string;
          status?: string;
          entered_at?: string;
          due_at?: string;
          exited_at?: string | null;
          entry_by?: string | null;
          exit_by?: string | null;
          overdue_alerted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "rider_trips_entry_by_fkey";
            columns: ["entry_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "rider_trips_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "rider_trips_exit_by_fkey";
            columns: ["exit_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "rider_trips_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "rider_trips_request_id_fkey";
            columns: ["request_id"];
            referencedRelation: "rider_requests";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "rider_trips_rider_id_fkey";
            columns: ["rider_id"];
            referencedRelation: "estate_riders";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      security_incidents: {
        Row: {
          id: string;
          estate_id: string;
          reported_by: string;
          incident_type: "incident" | "panic";
          severity: string;
          title: string;
          description: string | null;
          location: string | null;
          status: "open" | "acknowledged" | "resolved";
          created_at: string;
          acknowledged_at: string | null;
          acknowledged_by: string | null;
          latitude: number | null;
          longitude: number | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          reported_by: string;
          incident_type: "incident" | "panic";
          severity?: string;
          title: string;
          description?: string | null;
          location?: string | null;
          status?: "open" | "acknowledged" | "resolved";
          created_at?: string;
          acknowledged_at?: string | null;
          acknowledged_by?: string | null;
          latitude?: number | null;
          longitude?: number | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          reported_by?: string;
          incident_type?: "incident" | "panic";
          severity?: string;
          title?: string;
          description?: string | null;
          location?: string | null;
          status?: "open" | "acknowledged" | "resolved";
          created_at?: string;
          acknowledged_at?: string | null;
          acknowledged_by?: string | null;
          latitude?: number | null;
          longitude?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "security_incidents_acknowledged_by_fkey";
            columns: ["acknowledged_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "security_incidents_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "security_incidents_reported_by_fkey";
            columns: ["reported_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      support_tickets: {
        Row: {
          id: string;
          estate_id: string | null;
          user_id: string | null;
          subject: string;
          description: string;
          status: "open" | "in_progress" | "resolved";
          priority: "low" | "normal" | "high";
          assigned_notes: string | null;
          created_at: string;
          updated_at: string;
          resolved_at: string | null;
        };
        Insert: {
          id?: string;
          estate_id?: string | null;
          user_id?: string | null;
          subject: string;
          description: string;
          status?: "open" | "in_progress" | "resolved";
          priority?: "low" | "normal" | "high";
          assigned_notes?: string | null;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string | null;
          user_id?: string | null;
          subject?: string;
          description?: string;
          status?: "open" | "in_progress" | "resolved";
          priority?: "low" | "normal" | "high";
          assigned_notes?: string | null;
          created_at?: string;
          updated_at?: string;
          resolved_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "support_tickets_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "support_tickets_user_id_fkey";
            columns: ["user_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      vehicle_stickers: {
        Row: {
          id: string;
          estate_id: string;
          member_id: string;
          vehicle_plate: string;
          sticker_code: string;
          status: string;
          issued_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          member_id: string;
          vehicle_plate: string;
          sticker_code: string;
          status?: string;
          issued_by?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          member_id?: string;
          vehicle_plate?: string;
          sticker_code?: string;
          status?: string;
          issued_by?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vehicle_stickers_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "vehicle_stickers_issued_by_fkey";
            columns: ["issued_by"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "vehicle_stickers_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      vendors: {
        Row: {
          id: string;
          estate_id: string | null;
          name: string;
          verified: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id?: string | null;
          name: string;
          verified?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string | null;
          name?: string;
          verified?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "vendors_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      visitors: {
        Row: {
          id: string;
          estate_id: string;
          host_member_id: string;
          name: string;
          phone: string;
          vehicle: string | null;
          code: string;
          valid_from: string;
          valid_to: string;
          status: "pending" | "arrived" | "exited";
          created_at: string;
          exit_code: string | null;
        };
        Insert: {
          id?: string;
          estate_id: string;
          host_member_id: string;
          name: string;
          phone: string;
          vehicle?: string | null;
          code: string;
          valid_from: string;
          valid_to: string;
          status?: "pending" | "arrived" | "exited";
          created_at?: string;
          exit_code?: string | null;
        };
        Update: {
          id?: string;
          estate_id?: string;
          host_member_id?: string;
          name?: string;
          phone?: string;
          vehicle?: string | null;
          code?: string;
          valid_from?: string;
          valid_to?: string;
          status?: "pending" | "arrived" | "exited";
          created_at?: string;
          exit_code?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "visitors_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "visitors_host_member_id_fkey";
            columns: ["host_member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      wallet_accounts: {
        Row: {
          id: string;
          estate_id: string;
          member_id: string;
          balance: number;
          currency: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          estate_id: string;
          member_id: string;
          balance?: number;
          currency?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          estate_id?: string;
          member_id?: string;
          balance?: number;
          currency?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wallet_accounts_estate_id_fkey";
            columns: ["estate_id"];
            referencedRelation: "estates";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
          {
            foreignKeyName: "wallet_accounts_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: true;
          },
        ];
      };
      wallet_topup_intents: {
        Row: {
          reference: string;
          member_id: string;
          amount_kobo: number;
          created_at: string;
        };
        Insert: {
          reference: string;
          member_id: string;
          amount_kobo: number;
          created_at?: string;
        };
        Update: {
          reference?: string;
          member_id?: string;
          amount_kobo?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wallet_topup_intents_member_id_fkey";
            columns: ["member_id"];
            referencedRelation: "estate_members";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
      wallet_transactions: {
        Row: {
          id: string;
          wallet_id: string;
          label: string;
          amount: number;
          kind:
            "levy" | "topup" | "marketplace" | "artisan" | "delivery" | "transfer" | "adjustment";
          reference_id: string | null;
          at: string;
        };
        Insert: {
          id?: string;
          wallet_id: string;
          label: string;
          amount: number;
          kind:
            "levy" | "topup" | "marketplace" | "artisan" | "delivery" | "transfer" | "adjustment";
          reference_id?: string | null;
          at?: string;
        };
        Update: {
          id?: string;
          wallet_id?: string;
          label?: string;
          amount?: number;
          kind?:
            "levy" | "topup" | "marketplace" | "artisan" | "delivery" | "transfer" | "adjustment";
          reference_id?: string | null;
          at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_wallet_id_fkey";
            columns: ["wallet_id"];
            referencedRelation: "wallet_accounts";
            referencedColumns: ["id"];
            isOneToOne: false;
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      acknowledge_incident: { Args: { p_incident_id: string | null }; Returns: undefined };
      can_access_committee_channel: { Args: { p_channel_id: string | null }; Returns: boolean };
      can_handle_complaint: { Args: { p_complaint_id: string | null }; Returns: boolean };
      can_manage_governance: { Args: Record<string, never>; Returns: boolean };
      can_manage_meetings: { Args: Record<string, never>; Returns: boolean };
      can_manage_roles: { Args: Record<string, never>; Returns: boolean };
      can_post_discussion_channel: { Args: { p_channel_id: string | null }; Returns: boolean };
      can_read_discussion_channel: { Args: { p_channel_id: string | null }; Returns: boolean };
      checkout_cart: { Args: Record<string, never>; Returns: Json };
      claim_estate_invitations: { Args: Record<string, never>; Returns: number };
      claim_meeting_transcription: {
        Args: { p_meeting_id: string | null; p_storage_path: string | null };
        Returns: string;
      };
      create_complaint_routed: {
        Args: { p_title: string | null; p_description: string | null; p_category?: string | null };
        Returns: string;
      };
      create_estate_invite: {
        Args: {
          p_code: string | null;
          p_role?: "resident" | "guard" | "manager" | null;
          p_max_uses?: number | null;
          p_expires_days?: number | null;
        };
        Returns: string;
      };
      create_estate_with_manager: {
        Args: {
          p_name: string | null;
          p_slug: string | null;
          p_city?: string | null;
          p_address?: string | null;
          p_layout?: Json | null;
          p_security_rules?: Json | null;
          p_levy_config?: Json | null;
        };
        Returns: string;
      };
      create_visitor_pass: {
        Args: {
          p_name: string | null;
          p_phone: string | null;
          p_vehicle: string | null;
          p_valid_from: string | null;
          p_valid_to: string | null;
        };
        Returns: Json;
      };
      credit_verified_paystack_topup: {
        Args: {
          p_reference: string | null;
          p_user_id: string | null;
          p_amount_kobo: number | null;
        };
        Returns: Json;
      };
      current_estate_id: { Args: Record<string, never>; Returns: string };
      current_estate_module_enabled: { Args: { p_module: string | null }; Returns: boolean };
      current_member_id: { Args: Record<string, never>; Returns: string };
      current_member_role: {
        Args: Record<string, never>;
        Returns: "resident" | "guard" | "manager";
      };
      deliveries_inside: { Args: Record<string, never>; Returns: Json };
      ensure_discussion_channels: { Args: Record<string, never>; Returns: undefined };
      ensure_discussion_channels_for_estate: {
        Args: { p_estate_id: string | null };
        Returns: undefined;
      };
      estate_add_member_internal: {
        Args: {
          p_estate_id: string | null;
          p_email: string | null;
          p_role: "resident" | "guard" | "manager" | null;
          p_unit_label: string | null;
        };
        Returns: Json;
      };
      estate_levy_collection_summary: { Args: Record<string, never>; Returns: Json };
      estate_module_enabled: {
        Args: { p_estate_id: string | null; p_module: string | null };
        Returns: boolean;
      };
      finish_meeting_transcription: {
        Args: {
          p_meeting_id: string | null;
          p_job_id: string | null;
          p_storage_path: string | null;
          p_transcript: string | null;
        };
        Returns: undefined;
      };
      flag_overdue_deliveries: { Args: Record<string, never>; Returns: number };
      flag_overdue_rider_trips: { Args: Record<string, never>; Returns: number };
      gate_rider_request_status: { Args: { p_request_id: string | null }; Returns: Json };
      get_estate_branding: { Args: { p_estate_id: string | null }; Returns: Json };
      get_my_household: { Args: Record<string, never>; Returns: Json };
      get_my_profile: { Args: Record<string, never>; Returns: Json };
      governance_enabled: { Args: Record<string, never>; Returns: boolean };
      guard_ask_resident_for_rider: {
        Args: { p_rider_id: string | null; p_member_id: string | null };
        Returns: Json;
      };
      guard_log_delivery: {
        Args: {
          p_unit_label: string | null;
          p_rider_name: string | null;
          p_rider_phone: string | null;
          p_plate: string | null;
          p_company: string | null;
          p_rider_code: string | null;
        };
        Returns: Json;
      };
      guard_log_delivery_exit: { Args: { p_delivery_id: string | null }; Returns: Json };
      guard_start_escorted_rider_trip: {
        Args: { p_rider_id: string | null; p_member_id: string | null };
        Returns: Json;
      };
      haversine_m: {
        Args: {
          lat1: number | null;
          lon1: number | null;
          lat2: number | null;
          lon2: number | null;
        };
        Returns: number;
      };
      is_discussions_enabled: { Args: Record<string, never>; Returns: boolean };
      is_estate_staff: { Args: Record<string, never>; Returns: boolean };
      is_member_service_suspended: { Args: { p_member_id?: string | null }; Returns: boolean };
      is_platform_admin: { Args: Record<string, never>; Returns: boolean };
      join_estate: {
        Args: {
          p_slug: string | null;
          p_unit_label: string | null;
          p_household?: Json | null;
          p_role?: "resident" | "guard" | "manager" | null;
          p_invite_code?: string | null;
        };
        Returns: string;
      };
      list_estate_members_for_governance: { Args: Record<string, never>; Returns: Json };
      list_estate_riders: { Args: Record<string, never>; Returns: Json };
      list_my_notifications: { Args: { p_limit?: number | null }; Returns: Json };
      log_gate_entry: {
        Args: {
          p_who: string | null;
          p_unit_label: string | null;
          p_entry_type?: "visitor" | "delivery" | "artisan" | "resident" | "rider" | null;
          p_direction?: "in" | "out" | null;
        };
        Returns: string;
      };
      lookup_rider_code: { Args: { p_code: string | null }; Returns: Json };
      manager_add_member: {
        Args: {
          p_email: string | null;
          p_role: "resident" | "guard" | "manager" | null;
          p_unit_label?: string | null;
        };
        Returns: Json;
      };
      manager_add_units: {
        Args: { p_labels: string[] | null; p_block?: string | null };
        Returns: Json;
      };
      manager_bulk_add_members: { Args: { p_rows: Json | null }; Returns: Json };
      manager_cancel_member_invitation: {
        Args: { p_invitation_id: string | null };
        Returns: undefined;
      };
      manager_delete_unit: { Args: { p_unit_id: string | null }; Returns: undefined };
      manager_estate_id_or_raise: { Args: Record<string, never>; Returns: string };
      manager_estate_overview: { Args: Record<string, never>; Returns: Json };
      manager_geomap_snapshot: { Args: { p_active_within_minutes?: number | null }; Returns: Json };
      manager_issue_vehicle_sticker: {
        Args: { p_member_id: string | null; p_vehicle_plate: string | null };
        Returns: Json;
      };
      manager_list_people: { Args: Record<string, never>; Returns: Json };
      manager_list_riders: { Args: Record<string, never>; Returns: Json };
      manager_list_units: { Args: Record<string, never>; Returns: Json };
      manager_reissue_rider_sticker: { Args: { p_id: string | null }; Returns: string };
      manager_revoke_vehicle_sticker: { Args: { p_sticker_id: string | null }; Returns: undefined };
      manager_save_rider: {
        Args: {
          p_id: string | null;
          p_full_name: string | null;
          p_phone: string | null;
          p_bike_plate: string | null;
          p_bike_description: string | null;
          p_id_number: string | null;
          p_guarantor_name: string | null;
          p_guarantor_phone: string | null;
          p_notes: string | null;
          p_expires_on: string | null;
          p_consent: boolean | null;
        };
        Returns: Json;
      };
      manager_set_rider_photo: {
        Args: { p_id: string | null; p_photo_path: string | null };
        Returns: undefined;
      };
      manager_set_rider_status: {
        Args: { p_id: string | null; p_status: string | null; p_reason: string | null };
        Returns: undefined;
      };
      manager_unsuspend_resident: { Args: { p_member_id: string | null }; Returns: undefined };
      manager_update_estate: {
        Args: {
          p_name: string | null;
          p_address: string | null;
          p_city: string | null;
          p_rules: string | null;
          p_contact_phone?: string | null;
          p_contact_email?: string | null;
        };
        Returns: undefined;
      };
      manager_update_estate_geofence: {
        Args: { p_latitude: number | null; p_longitude: number | null; p_radius_m?: number | null };
        Returns: undefined;
      };
      manager_update_member: {
        Args: {
          p_member_id: string | null;
          p_status?: string | null;
          p_unit_label?: string | null;
        };
        Returns: Json;
      };
      manager_update_rider_settings: {
        Args: {
          p_enabled: boolean | null;
          p_call_in_enabled: boolean | null;
          p_max_trip_minutes: number | null;
          p_hours_start: string | null;
          p_hours_end: string | null;
        };
        Returns: undefined;
      };
      mark_notifications_read: { Args: { p_ids?: string[] | null }; Returns: number };
      member_service_ok: { Args: Record<string, never>; Returns: boolean };
      my_rider_activity: { Args: Record<string, never>; Returns: Json };
      normalize_unit_label: { Args: { p_label: string | null }; Returns: string };
      notify_estate_member: {
        Args: {
          p_member_id: string | null;
          p_estate_id: string | null;
          p_kind:
            | "meeting_scheduled"
            | "meeting_reminder_24h"
            | "meeting_reminder_1h"
            | "complaint_routed"
            | "complaint_assigned"
            | "security_alert"
            | "rider_update"
            | null;
          p_title: string | null;
          p_body: string | null;
          p_link?: string | null;
          p_meta?: Json | null;
        };
        Returns: string;
      };
      notify_meeting_scheduled: { Args: { p_meeting_id: string | null }; Returns: number };
      notify_security_staff: { Args: { p_incident_id: string | null }; Returns: number };
      platform_acknowledge_incident: { Args: { p_incident_id: string | null }; Returns: undefined };
      platform_add_member: {
        Args: {
          p_estate_id: string | null;
          p_email: string | null;
          p_role: "resident" | "guard" | "manager" | null;
          p_unit_label?: string | null;
        };
        Returns: Json;
      };
      platform_appoint_manager: {
        Args: { p_estate_id: string | null; p_email: string | null; p_unit_label?: string | null };
        Returns: Json;
      };
      platform_bulk_add_members: {
        Args: { p_estate_id: string | null; p_rows: Json | null };
        Returns: Json;
      };
      platform_cancel_member_invitation: {
        Args: { p_invitation_id: string | null };
        Returns: undefined;
      };
      platform_create_estate: {
        Args: {
          p_name: string | null;
          p_slug: string | null;
          p_city?: string | null;
          p_address?: string | null;
        };
        Returns: Json;
      };
      platform_create_invite: {
        Args: {
          p_estate_id: string | null;
          p_code: string | null;
          p_role?: "resident" | "guard" | "manager" | null;
          p_max_uses?: number | null;
          p_expires_days?: number | null;
        };
        Returns: Json;
      };
      platform_delete_levy: { Args: { p_levy_id: string | null }; Returns: undefined };
      platform_geomap_snapshot: {
        Args: { p_active_within_minutes?: number | null };
        Returns: Json;
      };
      platform_get_estate: { Args: { p_estate_id: string | null }; Returns: Json };
      platform_get_user: { Args: { p_user_id: string | null }; Returns: Json };
      platform_list_admins: { Args: Record<string, never>; Returns: Json };
      platform_list_audit:
        | { Args: { p_limit?: number | null }; Returns: Json }
        | {
            Args: {
              p_limit?: number | null;
              p_estate_id?: string | null;
              p_action_prefix?: string | null;
            };
            Returns: Json;
          };
      platform_list_entry_logs: {
        Args: { p_query?: string | null; p_estate_id?: string | null; p_limit?: number | null };
        Returns: Json;
      };
      platform_list_estates: { Args: Record<string, never>; Returns: Json };
      platform_list_incidents: {
        Args: { p_status?: "open" | "acknowledged" | "resolved" | null; p_limit?: number | null };
        Returns: Json;
      };
      platform_list_invites: { Args: { p_estate_id?: string | null }; Returns: Json };
      platform_list_levies: { Args: { p_estate_id: string | null }; Returns: Json };
      platform_list_members: { Args: { p_estate_id: string | null }; Returns: Json };
      platform_list_paystack_references: { Args: { p_limit?: number | null }; Returns: Json };
      platform_list_support_tickets: {
        Args: { p_status?: "open" | "in_progress" | "resolved" | null };
        Returns: Json;
      };
      platform_list_transactions: {
        Args: { p_estate_id?: string | null; p_limit?: number | null };
        Returns: Json;
      };
      platform_member_ledger: {
        Args: { p_member_id: string | null; p_limit?: number | null };
        Returns: Json;
      };
      platform_overview_stats: { Args: Record<string, never>; Returns: Json };
      platform_recent_activity: { Args: { p_limit?: number | null }; Returns: Json };
      platform_revoke_invite: { Args: { p_invite_id: string | null }; Returns: undefined };
      platform_search_users: {
        Args: { p_query: string | null; p_limit?: number | null };
        Returns: Json;
      };
      platform_set_admin: {
        Args: { p_email: string | null; p_grant?: boolean | null };
        Returns: Json;
      };
      platform_set_estate_status: {
        Args: {
          p_estate_id: string | null;
          p_status: "active" | "suspended" | "archived" | "pending" | null;
        };
        Returns: Json;
      };
      platform_set_vehicle_sticker_policy: {
        Args: {
          p_estate_id: string | null;
          p_enabled: boolean | null;
          p_resident_quota: number | null;
        };
        Returns: undefined;
      };
      platform_update_estate:
        | {
            Args: {
              p_estate_id: string | null;
              p_name?: string | null;
              p_city?: string | null;
              p_address?: string | null;
            };
            Returns: Json;
          }
        | {
            Args: {
              p_estate_id: string | null;
              p_name?: string | null;
              p_city?: string | null;
              p_address?: string | null;
              p_branding?: Json | null;
            };
            Returns: Json;
          };
      platform_update_estate_geofence: {
        Args: {
          p_estate_id: string | null;
          p_latitude: number | null;
          p_longitude: number | null;
          p_radius_m?: number | null;
        };
        Returns: undefined;
      };
      platform_update_estate_modules:
        | {
            Args: {
              p_estate_id: string | null;
              p_marketplace?: boolean | null;
              p_artisans?: boolean | null;
            };
            Returns: Json;
          }
        | {
            Args: {
              p_estate_id: string | null;
              p_marketplace?: boolean | null;
              p_artisans?: boolean | null;
              p_governance?: boolean | null;
              p_discussions?: boolean | null;
            };
            Returns: Json;
          };
      platform_update_member: {
        Args: {
          p_member_id: string | null;
          p_role?: "resident" | "guard" | "manager" | null;
          p_status?: string | null;
          p_unit_label?: string | null;
        };
        Returns: Json;
      };
      platform_update_support_ticket: {
        Args: {
          p_ticket_id: string | null;
          p_status?: "open" | "in_progress" | "resolved" | null;
          p_priority?: "low" | "normal" | "high" | null;
          p_assigned_notes?: string | null;
        };
        Returns: undefined;
      };
      platform_upsert_levy: {
        Args: {
          p_estate_id: string | null;
          p_levy_id?: string | null;
          p_name?: string | null;
          p_amount?: number | null;
          p_period?: string | null;
          p_due_at?: string | null;
        };
        Returns: string;
      };
      platform_wallet_adjust: {
        Args: { p_member_id: string | null; p_amount: number | null; p_reason: string | null };
        Returns: Json;
      };
      platform_write_audit: {
        Args: {
          p_action: string | null;
          p_entity_type: string | null;
          p_entity_id?: string | null;
          p_estate_id?: string | null;
          p_meta?: Json | null;
        };
        Returns: string;
      };
      process_meeting_reminders: { Args: Record<string, never>; Returns: Json };
      random_gate_code: { Args: { p_length?: number | null }; Returns: string };
      reconcile_levy_payment: {
        Args: {
          p_payment_id: string | null;
          p_status: "unmatched" | "matched" | "disputed" | "written_off" | null;
          p_note?: string | null;
        };
        Returns: undefined;
      };
      record_external_order: {
        Args: {
          p_source: string | null;
          p_external_order_id: string | null;
          p_label: string | null;
          p_total: number | null;
          p_status?: string | null;
          p_metadata?: Json | null;
        };
        Returns: string;
      };
      record_member_location: {
        Args: {
          p_latitude: number | null;
          p_longitude: number | null;
          p_accuracy_m?: number | null;
        };
        Returns: undefined;
      };
      register_push_token: { Args: { p_token: string | null }; Returns: undefined };
      report_security_incident: {
        Args: {
          p_incident_type: "incident" | "panic" | null;
          p_title: string | null;
          p_description?: string | null;
          p_location?: string | null;
          p_latitude?: number | null;
          p_longitude?: number | null;
        };
        Returns: string;
      };
      resident_cancel_rider_request: { Args: { p_request_id: string | null }; Returns: undefined };
      resident_request_rider: { Args: { p_rider_id: string | null }; Returns: Json };
      resident_respond_rider_request: {
        Args: { p_request_id: string | null; p_approve: boolean | null };
        Returns: Json;
      };
      resolve_complaint_route: {
        Args: {
          p_estate_id: string | null;
          p_category: string | null;
          p_unit_label?: string | null;
        };
        Returns: {
          governance_role_id: string | null;
          assigned_member_id: string | null;
          role_title: string | null;
        }[];
      };
      resolve_incident: { Args: { p_incident_id: string | null }; Returns: undefined };
      resolve_unit_label: {
        Args: { p_estate_id: string | null; p_label: string | null };
        Returns: string;
      };
      restore_member_service: {
        Args: { p_member_id: string | null; p_levy_id: string | null };
        Returns: undefined;
      };
      rider_trips_inside: { Args: Record<string, never>; Returns: Json };
      seed_default_governance_roles: { Args: Record<string, never>; Returns: number };
      unread_notification_count: { Args: Record<string, never>; Returns: number };
      unregister_push_token: { Args: { p_token: string | null }; Returns: undefined };
      update_complaint_status: {
        Args: { p_complaint_id: string | null; p_status: string | null };
        Returns: undefined;
      };
      update_my_household: { Args: { p_household: Json | null }; Returns: undefined };
      validate_estate_invite: {
        Args: {
          p_estate_id: string | null;
          p_code: string | null;
          p_role: "resident" | "guard" | "manager" | null;
        };
        Returns: boolean;
      };
      vehicle_sticker_summary: { Args: Record<string, never>; Returns: Json };
      verify_gate_code: { Args: { p_code: string | null }; Returns: Json };
      verify_visitor_code: { Args: { p_code: string | null }; Returns: Json };
      wallet_pay_levy: { Args: { p_levy_id: string | null }; Returns: Json };
      wallet_send: {
        Args: { p_to_member_id: string | null; p_amount: number | null; p_note?: string | null };
        Returns: Json;
      };
      wallet_topup: { Args: { p_amount: number | null }; Returns: Json };
      wallet_topup_paystack: {
        Args: { p_reference: string | null; p_amount: number | null };
        Returns: Json;
      };
    };
    Enums: {
      action_item_status: "open" | "in_progress" | "done" | "cancelled";
      booking_status: "pending" | "accepted" | "in_progress" | "completed";
      complaint_status: "open" | "in_progress" | "resolved";
      discussion_channel_kind: "announcements" | "general" | "topic";
      discussion_post_policy: "managers_only" | "all_members";
      entry_direction: "in" | "out";
      entry_type: "visitor" | "delivery" | "artisan" | "resident" | "rider";
      estate_status: "active" | "suspended" | "archived" | "pending";
      governance_scope: "estate" | "block" | "finance" | "security" | "maintenance";
      incident_status: "open" | "acknowledged" | "resolved";
      incident_type: "incident" | "panic";
      levy_reconciliation_status: "unmatched" | "matched" | "disputed" | "written_off";
      meeting_cadence: "weekly" | "monthly" | "quarterly" | "one_off";
      meeting_status: "scheduled" | "in_progress" | "completed" | "cancelled";
      member_role: "resident" | "guard" | "manager";
      notification_kind:
        | "meeting_scheduled"
        | "meeting_reminder_24h"
        | "meeting_reminder_1h"
        | "complaint_routed"
        | "complaint_assigned"
        | "security_alert"
        | "rider_update";
      support_ticket_priority: "low" | "normal" | "high";
      support_ticket_status: "open" | "in_progress" | "resolved";
      transcript_status: "none" | "processing" | "draft" | "published";
      txn_kind:
        "levy" | "topup" | "marketplace" | "artisan" | "delivery" | "transfer" | "adjustment";
      visitor_status: "pending" | "arrived" | "exited";
    };
    CompositeTypes: { [_ in never]: never };
  };
};
