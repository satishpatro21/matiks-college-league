// HAND-WRITTEN from supabase/migrations/*.sql in the `supabase gen types typescript` format.
// The Supabase CLI is not linked on this machine. Update this file in the same change
// as any migration that alters tables, enums or functions.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      activity_log: {
        Row: {
          action: string
          actor_email: string | null
          actor_id: string | null
          created_at: string
          entity: string
          entity_id: string
          field: string | null
          id: number
          meta: Json | null
          new_value: string | null
          old_value: string | null
          registration_id: string
        }
        Insert: {
          action: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          entity: string
          entity_id: string
          field?: string | null
          id?: never
          meta?: Json | null
          new_value?: string | null
          old_value?: string | null
          registration_id: string
        }
        Update: {
          action?: string
          actor_email?: string | null
          actor_id?: string | null
          created_at?: string
          entity?: string
          entity_id?: string
          field?: string | null
          id?: never
          meta?: Json | null
          new_value?: string | null
          old_value?: string | null
          registration_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_log_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      admin_profiles: {
        Row: {
          created_at: string
          email: string
          name: string | null
          role: Database["public"]["Enums"]["admin_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          name?: string | null
          role?: Database["public"]["Enums"]["admin_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          name?: string | null
          role?: Database["public"]["Enums"]["admin_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          created_at: string
          id: boolean
          registrations_paused: boolean
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          id?: boolean
          registrations_paused?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          id?: boolean
          registrations_paused?: boolean
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ambassadors: {
        Row: {
          active: boolean
          college_id: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          phone: string | null
          referral_code: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          college_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          phone?: string | null
          referral_code: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          college_id?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          phone?: string | null
          referral_code?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ambassadors_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
        ]
      }
      badges: {
        Row: {
          badge: string
          earned_at: string
          registration_id: string
        }
        Insert: {
          badge: string
          earned_at?: string
          registration_id: string
        }
        Update: {
          badge?: string
          earned_at?: string
          registration_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "badges_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          sender_id: string | null
          sender_name: string
          sender_role: string
          thread_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_name?: string
          sender_role?: string
          thread_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sender_id?: string | null
          sender_name?: string
          sender_role?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reads: {
        Row: {
          last_read_at: string
          thread_id: string
          user_id: string
        }
        Insert: {
          last_read_at?: string
          thread_id: string
          user_id: string
        }
        Update: {
          last_read_at?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_reads_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "chat_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_threads: {
        Row: {
          created_at: string
          id: string
          kind: string
          last_message_at: string | null
          registration_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          last_message_at?: string | null
          registration_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          last_message_at?: string | null
          registration_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_threads_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: true
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      certificates: {
        Row: {
          contact_id: string
          hidden: boolean
          id: string
          issued_at: string
          recipient_name: string
          registration_id: string
          updated_at: string
        }
        Insert: {
          contact_id: string
          hidden?: boolean
          id?: string
          issued_at?: string
          recipient_name: string
          registration_id: string
          updated_at?: string
        }
        Update: {
          contact_id?: string
          hidden?: boolean
          id?: string
          issued_at?: string
          recipient_name?: string
          registration_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: true
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "certificates_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      college_access: {
        Row: {
          created_at: string
          invited_by: string | null
          registration_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          invited_by?: string | null
          registration_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          invited_by?: string | null
          registration_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "college_access_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      colleges: {
        Row: {
          city: string | null
          college_type: Database["public"]["Enums"]["college_type"]
          country: Database["public"]["Enums"]["country"]
          created_at: string
          id: string
          logo_url: string | null
          name: string
          normalized_name: string | null
          short_name: string | null
          slug: string
          state: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          city?: string | null
          college_type?: Database["public"]["Enums"]["college_type"]
          country?: Database["public"]["Enums"]["country"]
          created_at?: string
          id?: string
          logo_url?: string | null
          name: string
          short_name?: string | null
          slug?: string
          state?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          city?: string | null
          college_type?: Database["public"]["Enums"]["college_type"]
          country?: Database["public"]["Enums"]["country"]
          created_at?: string
          id?: string
          logo_url?: string | null
          name?: string
          short_name?: string | null
          slug?: string
          state?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      contacts: {
        Row: {
          address: string | null
          course: string | null
          created_at: string
          email: string
          id: string
          is_primary: boolean
          matiks_username: string | null
          merch_description: string | null
          merch_sent: boolean
          merch_sent_at: string | null
          name: string
          phone: string | null
          pincode: string | null
          registration_id: string
          role: Database["public"]["Enums"]["contact_role"]
          tshirt_size: Database["public"]["Enums"]["tshirt_size"] | null
          updated_at: string
          year: string | null
        }
        Insert: {
          address?: string | null
          course?: string | null
          created_at?: string
          email: string
          id?: string
          is_primary?: boolean
          matiks_username?: string | null
          merch_description?: string | null
          merch_sent?: boolean
          merch_sent_at?: string | null
          name: string
          phone?: string | null
          pincode?: string | null
          registration_id: string
          role?: Database["public"]["Enums"]["contact_role"]
          tshirt_size?: Database["public"]["Enums"]["tshirt_size"] | null
          updated_at?: string
          year?: string | null
        }
        Update: {
          address?: string | null
          course?: string | null
          created_at?: string
          email?: string
          id?: string
          is_primary?: boolean
          matiks_username?: string | null
          merch_description?: string | null
          merch_sent?: boolean
          merch_sent_at?: string | null
          name?: string
          phone?: string | null
          pincode?: string | null
          registration_id?: string
          role?: Database["public"]["Enums"]["contact_role"]
          tshirt_size?: Database["public"]["Enums"]["tshirt_size"] | null
          updated_at?: string
          year?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contacts_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      duel_rounds: {
        Row: {
          attempted: number | null
          best_combo: number | null
          college_id: string | null
          correct: number | null
          expires_at: string
          hidden: boolean
          id: string
          invite_code: string | null
          ip_hash: string
          issued_at: string
          player_name: string | null
          score: number | null
          seed: number
          submitted_at: string | null
        }
        Insert: {
          attempted?: number | null
          best_combo?: number | null
          college_id?: string | null
          correct?: number | null
          expires_at: string
          hidden?: boolean
          id?: string
          invite_code?: string | null
          ip_hash: string
          issued_at?: string
          player_name?: string | null
          score?: number | null
          seed: number
          submitted_at?: string | null
        }
        Update: {
          attempted?: number | null
          best_combo?: number | null
          college_id?: string | null
          correct?: number | null
          expires_at?: string
          hidden?: boolean
          id?: string
          invite_code?: string | null
          ip_hash?: string
          issued_at?: string
          player_name?: string | null
          score?: number | null
          seed?: number
          submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "duel_rounds_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "duel_rounds_invite_code_fkey"
            columns: ["invite_code"]
            isOneToOne: false
            referencedRelation: "invite_codes"
            referencedColumns: ["code"]
          },
        ]
      }
      email_verifications: {
        Row: {
          attempts: number
          code_hash: string
          created_at: string
          email: string
          expires_at: string
          id: string
          user_id: string
          verified_at: string | null
        }
        Insert: {
          attempts?: number
          code_hash: string
          created_at?: string
          email: string
          expires_at: string
          id?: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          attempts?: number
          code_hash?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: [
        ]
      }
      join_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          email: string
          id: string
          name: string
          phone: string | null
          registration_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          email: string
          id?: string
          name: string
          phone?: string | null
          registration_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          email?: string
          id?: string
          name?: string
          phone?: string | null
          registration_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "join_requests_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      invite_codes: {
        Row: {
          code: string
          college_id: string | null
          created_at: string
          display_name: string | null
          kind: string
          registration_id: string | null
          score: number | null
          user_id: string | null
        }
        Insert: {
          code: string
          college_id?: string | null
          created_at?: string
          display_name?: string | null
          kind: string
          registration_id?: string | null
          score?: number | null
          user_id?: string | null
        }
        Update: {
          code?: string
          college_id?: string | null
          created_at?: string
          display_name?: string | null
          kind?: string
          registration_id?: string | null
          score?: number | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invite_codes_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invite_codes_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      leagues: {
        Row: {
          created_at: string
          end_date: string | null
          id: string
          max_colleges: number | null
          name: string
          registration_deadline: string | null
          registration_open: boolean
          season: number
          slug: string
          start_date: string | null
          status: Database["public"]["Enums"]["league_status"]
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date?: string | null
          id?: string
          max_colleges?: number | null
          name: string
          registration_deadline?: string | null
          registration_open?: boolean
          season: number
          slug: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["league_status"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          id?: string
          max_colleges?: number | null
          name?: string
          registration_deadline?: string | null
          registration_open?: boolean
          season?: number
          slug?: string
          start_date?: string | null
          status?: Database["public"]["Enums"]["league_status"]
          updated_at?: string
        }
        Relationships: []
      }
      matches: {
        Row: {
          college_a_id: string
          college_b_id: string
          created_at: string
          id: string
          league_id: string
          round: string
          scheduled_at: string | null
          score_a: number | null
          score_b: number | null
          updated_at: string
          winner_id: string | null
        }
        Insert: {
          college_a_id: string
          college_b_id: string
          created_at?: string
          id?: string
          league_id: string
          round: string
          scheduled_at?: string | null
          score_a?: number | null
          score_b?: number | null
          updated_at?: string
          winner_id?: string | null
        }
        Update: {
          college_a_id?: string
          college_b_id?: string
          created_at?: string
          id?: string
          league_id?: string
          round?: string
          scheduled_at?: string | null
          score_a?: number | null
          score_b?: number | null
          updated_at?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_college_a_id_fkey"
            columns: ["college_a_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_college_b_id_fkey"
            columns: ["college_b_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_winner_id_fkey"
            columns: ["winner_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          link: string | null
          read_at: string | null
          registration_id: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          read_at?: string | null
          registration_id?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          read_at?: string | null
          registration_id?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_access: {
        Row: {
          claimed_at: string | null
          claimed_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string | null
          registration_id: string
          revoked_at: string | null
        }
        Insert: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          registration_id: string
          revoked_at?: string | null
        }
        Update: {
          claimed_at?: string | null
          claimed_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string | null
          registration_id?: string
          revoked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pending_access_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_contacts: {
        Row: {
          audience: Database["public"]["Enums"]["outreach_audience"]
          confidence: Database["public"]["Enums"]["outreach_confidence"]
          contact_type: Database["public"]["Enums"]["outreach_contact_type"]
          contact_value: string
          created_at: string
          created_by: string | null
          detail: string | null
          found_on: string
          full_name: string | null
          id: string
          institution_id: string
          mx_ok: boolean | null
          normalized: string | null
          notes: string | null
          org_name: string | null
          role_title: string | null
          source_url: string
          status: Database["public"]["Enums"]["outreach_contact_status"]
          updated_at: string
        }
        Insert: {
          audience?: Database["public"]["Enums"]["outreach_audience"]
          confidence?: Database["public"]["Enums"]["outreach_confidence"]
          contact_type: Database["public"]["Enums"]["outreach_contact_type"]
          contact_value: string
          created_at?: string
          created_by?: string | null
          detail?: string | null
          found_on?: string
          full_name?: string | null
          id?: string
          institution_id: string
          mx_ok?: boolean | null
          normalized?: string | null
          notes?: string | null
          org_name?: string | null
          role_title?: string | null
          source_url: string
          status?: Database["public"]["Enums"]["outreach_contact_status"]
          updated_at?: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["outreach_audience"]
          confidence?: Database["public"]["Enums"]["outreach_confidence"]
          contact_type?: Database["public"]["Enums"]["outreach_contact_type"]
          contact_value?: string
          created_at?: string
          created_by?: string | null
          detail?: string | null
          found_on?: string
          full_name?: string | null
          id?: string
          institution_id?: string
          mx_ok?: boolean | null
          normalized?: string | null
          notes?: string | null
          org_name?: string | null
          role_title?: string | null
          source_url?: string
          status?: Database["public"]["Enums"]["outreach_contact_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_contacts_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "outreach_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_institutions: {
        Row: {
          calendar_url: string | null
          city: string | null
          college_id: string | null
          control: Database["public"]["Enums"]["outreach_control"] | null
          country: string
          created_at: string
          created_by: string | null
          id: string
          name: string
          normalized_name: string | null
          notes: string | null
          priority: number
          scorecard_id: number | null
          spring_term_start: string | null
          state: string | null
          status: Database["public"]["Enums"]["outreach_institution_status"]
          student_org_url: string | null
          type: Database["public"]["Enums"]["outreach_institution_type"]
          undergrad_size: number | null
          updated_at: string
          website: string | null
        }
        Insert: {
          calendar_url?: string | null
          city?: string | null
          college_id?: string | null
          control?: Database["public"]["Enums"]["outreach_control"] | null
          country?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          normalized_name?: string | null
          notes?: string | null
          priority?: number
          scorecard_id?: number | null
          spring_term_start?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["outreach_institution_status"]
          student_org_url?: string | null
          type?: Database["public"]["Enums"]["outreach_institution_type"]
          undergrad_size?: number | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          calendar_url?: string | null
          city?: string | null
          college_id?: string | null
          control?: Database["public"]["Enums"]["outreach_control"] | null
          country?: string
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          normalized_name?: string | null
          notes?: string | null
          priority?: number
          scorecard_id?: number | null
          spring_term_start?: string | null
          state?: string | null
          status?: Database["public"]["Enums"]["outreach_institution_status"]
          student_org_url?: string | null
          type?: Database["public"]["Enums"]["outreach_institution_type"]
          undergrad_size?: number | null
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "outreach_institutions_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_messages: {
        Row: {
          approved_at: string | null
          body: string
          channel: Database["public"]["Enums"]["outreach_channel"]
          contact_id: string
          created_at: string
          created_by: string | null
          follow_up_1_due: string | null
          follow_up_2_due: string | null
          id: string
          kind: Database["public"]["Enums"]["outreach_message_kind"]
          personalization: Json
          replied_at: string | null
          reply_notes: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["outreach_message_status"]
          subject: string | null
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          body: string
          channel: Database["public"]["Enums"]["outreach_channel"]
          contact_id: string
          created_at?: string
          created_by?: string | null
          follow_up_1_due?: string | null
          follow_up_2_due?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["outreach_message_kind"]
          personalization?: Json
          replied_at?: string | null
          reply_notes?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["outreach_message_status"]
          subject?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          body?: string
          channel?: Database["public"]["Enums"]["outreach_channel"]
          contact_id?: string
          created_at?: string
          created_by?: string | null
          follow_up_1_due?: string | null
          follow_up_2_due?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["outreach_message_kind"]
          personalization?: Json
          replied_at?: string | null
          reply_notes?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["outreach_message_status"]
          subject?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_messages_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "outreach_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_settings: {
        Row: {
          company_name: string
          contact_email: string
          daily_cap: number
          id: boolean
          league_name: string
          league_start: string
          postal_address: string | null
          sender_name: string
          updated_at: string
        }
        Insert: {
          company_name?: string
          contact_email?: string
          daily_cap?: number
          id?: boolean
          league_name?: string
          league_start?: string
          postal_address?: string | null
          sender_name?: string
          updated_at?: string
        }
        Update: {
          company_name?: string
          contact_email?: string
          daily_cap?: number
          id?: boolean
          league_name?: string
          league_start?: string
          postal_address?: string | null
          sender_name?: string
          updated_at?: string
        }
        Relationships: [

        ]
      }
      outreach_sources: {
        Row: {
          created_at: string
          id: string
          institution_id: string
          last_checked_at: string | null
          source_type: Database["public"]["Enums"]["outreach_source_type"]
          title: string | null
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          institution_id: string
          last_checked_at?: string | null
          source_type?: Database["public"]["Enums"]["outreach_source_type"]
          title?: string | null
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          institution_id?: string
          last_checked_at?: string | null
          source_type?: Database["public"]["Enums"]["outreach_source_type"]
          title?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "outreach_sources_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "outreach_institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      outreach_templates: {
        Row: {
          audience: string
          body: string
          channel: string
          id: string
          kind: Database["public"]["Enums"]["outreach_message_kind"]
          subject: string | null
          updated_at: string
        }
        Insert: {
          audience: string
          body: string
          channel: string
          id?: string
          kind: Database["public"]["Enums"]["outreach_message_kind"]
          subject?: string | null
          updated_at?: string
        }
        Update: {
          audience?: string
          body?: string
          channel?: string
          id?: string
          kind?: Database["public"]["Enums"]["outreach_message_kind"]
          subject?: string | null
          updated_at?: string
        }
        Relationships: [

        ]
      }
      participants: {
        Row: {
          created_at: string
          email: string | null
          id: string
          matiks_username: string
          name: string
          registration_id: string
          updated_at: string
          year: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          matiks_username: string
          name: string
          registration_id: string
          updated_at?: string
          year?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          matiks_username?: string
          name?: string
          registration_id?: string
          updated_at?: string
          year?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "participants_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      registration_drafts: {
        Row: {
          data: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          data?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          data?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
        ]
      }
      registrations: {
        Row: {
          admin_first_viewed_at: string | null
          admin_notes: string | null
          email_verified_at: string | null
          pass_code: string
          target_players: number | null
          club_logo_url: string | null
          club_name: string | null
          college_email: string | null
          college_id: string
          college_logo_url: string | null
          created_at: string
          created_by: string | null
          deny_reason: string | null
          email_domain: string | null
          id: string
          invite_code: string | null
          league_end: string | null
          league_id: string
          league_start: string | null
          participant_count: number
          poc_email: string
          prize_pool_override: number | null
          referral_code: string | null
          registration_start: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          stage: Database["public"]["Enums"]["registration_stage"]
          stage_override: Database["public"]["Enums"]["registration_stage"] | null
          status: Database["public"]["Enums"]["registration_status"]
          team_name: string | null
          updated_at: string
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
        }
        Insert: {
          admin_first_viewed_at?: string | null
          admin_notes?: string | null
          email_verified_at?: string | null
          pass_code?: string
          target_players?: number | null
          club_logo_url?: string | null
          club_name?: string | null
          college_email?: string | null
          college_id: string
          college_logo_url?: string | null
          created_at?: string
          created_by?: string | null
          deny_reason?: string | null
          email_domain?: string | null
          id?: string
          invite_code?: string | null
          league_end?: string | null
          league_id: string
          league_start?: string | null
          participant_count?: number
          poc_email: string
          prize_pool_override?: number | null
          referral_code?: string | null
          registration_start?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          stage?: Database["public"]["Enums"]["registration_stage"]
          stage_override?: Database["public"]["Enums"]["registration_stage"] | null
          status?: Database["public"]["Enums"]["registration_status"]
          team_name?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Update: {
          admin_first_viewed_at?: string | null
          admin_notes?: string | null
          email_verified_at?: string | null
          pass_code?: string
          target_players?: number | null
          club_logo_url?: string | null
          club_name?: string | null
          college_email?: string | null
          college_id?: string
          college_logo_url?: string | null
          created_at?: string
          created_by?: string | null
          deny_reason?: string | null
          email_domain?: string | null
          id?: string
          invite_code?: string | null
          league_end?: string | null
          league_id?: string
          league_start?: string | null
          participant_count?: number
          poc_email?: string
          prize_pool_override?: number | null
          referral_code?: string | null
          registration_start?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          stage?: Database["public"]["Enums"]["registration_stage"]
          stage_override?: Database["public"]["Enums"]["registration_stage"] | null
          status?: Database["public"]["Enums"]["registration_status"]
          team_name?: string | null
          updated_at?: string
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "registrations_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registrations_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
      suppression_list: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          normalized: string | null
          note: string | null
          reason: string
          value: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          normalized?: string | null
          note?: string | null
          reason?: string
          value: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          normalized?: string | null
          note?: string | null
          reason?: string
          value?: string
        }
        Relationships: [

        ]
      }
      squad_invites: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          registration_id: string
          revoked_at: string | null
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          registration_id: string
          revoked_at?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          registration_id?: string
          revoked_at?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "squad_invites_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
      verified_accounts: {
        Row: {
          method: string
          user_id: string
          verified_at: string
        }
        Insert: {
          method: string
          user_id: string
          verified_at?: string
        }
        Update: {
          method?: string
          user_id?: string
          verified_at?: string
        }
        Relationships: [
        ]
      }
      winners: {
        Row: {
          address: string | null
          created_at: string
          email: string | null
          id: string
          matiks_username: string | null
          merch_description: string | null
          merch_sent: boolean
          merch_sent_at: string | null
          name: string | null
          paid_at: string | null
          payment_reference: string | null
          payment_status: Database["public"]["Enums"]["payment_status"]
          phone: string | null
          pincode: string | null
          position: string
          prize_amount: number
          prize_type: Database["public"]["Enums"]["prize_type"]
          registration_id: string
          tshirt_size: Database["public"]["Enums"]["tshirt_size"] | null
          updated_at: string
          upi_id: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string
          email?: string | null
          id?: string
          matiks_username?: string | null
          merch_description?: string | null
          merch_sent?: boolean
          merch_sent_at?: string | null
          name?: string | null
          paid_at?: string | null
          payment_reference?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          phone?: string | null
          pincode?: string | null
          position: string
          prize_amount?: number
          prize_type?: Database["public"]["Enums"]["prize_type"]
          registration_id: string
          tshirt_size?: Database["public"]["Enums"]["tshirt_size"] | null
          updated_at?: string
          upi_id?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string | null
          id?: string
          matiks_username?: string | null
          merch_description?: string | null
          merch_sent?: boolean
          merch_sent_at?: string | null
          name?: string | null
          paid_at?: string | null
          payment_reference?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"]
          phone?: string | null
          pincode?: string | null
          position?: string
          prize_amount?: number
          prize_type?: Database["public"]["Enums"]["prize_type"]
          registration_id?: string
          tshirt_size?: Database["public"]["Enums"]["tshirt_size"] | null
          updated_at?: string
          upi_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "winners_registration_id_fkey"
            columns: ["registration_id"]
            isOneToOne: false
            referencedRelation: "registrations"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      registration_overview: {
        Row: {
          auto_prize_pool: number | null
          city: string | null
          club_logo_url: string | null
          club_name: string | null
          college_email: string | null
          college_id: string | null
          college_logo_url: string | null
          college_name: string | null
          contacts_merch_sent: number | null
          contacts_total: number | null
          country: Database["public"]["Enums"]["country"] | null
          created_at: string | null
          created_by: string | null
          deny_reason: string | null
          domain_mismatch: boolean | null
          effective_stage: Database["public"]["Enums"]["registration_stage"] | null
          email_domain: string | null
          has_poc_access: boolean | null
          admin_first_viewed_at: string | null
          email_verified_at: string | null
          pass_code: string | null
          poc_unverified: boolean | null
          reviewed_at: string | null
          target_players: number | null
          league_end: string | null
          league_id: string | null
          league_name: string | null
          league_start: string | null
          participant_count: number | null
          poc_email: string | null
          primary_poc_email: string | null
          primary_poc_name: string | null
          primary_poc_phone: string | null
          prize_paid_amount: number | null
          prize_pool: number | null
          prize_pool_override: number | null
          referral_code: string | null
          registration_id: string | null
          registration_start: string | null
          review_status: Database["public"]["Enums"]["registration_status"] | null
          stage: Database["public"]["Enums"]["registration_stage"] | null
          stage_override: Database["public"]["Enums"]["registration_stage"] | null
          state: string | null
          team_name: string | null
          updated_at: string | null
          utm_source: string | null
          winners_paid: number | null
          winners_total: number | null
        }
        Relationships: [
          {
            foreignKeyName: "registrations_college_id_fkey"
            columns: ["college_id"]
            isOneToOne: false
            referencedRelation: "colleges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "registrations_league_id_fkey"
            columns: ["league_id"]
            isOneToOne: false
            referencedRelation: "leagues"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      account_verified: { Args: { p_user_id: string }; Returns: boolean }
      cancel_my_join_request: { Args: { p_request_id: string }; Returns: undefined }
      check_email_verification: { Args: { p_code_hash: string; p_email: string }; Returns: string }
      college_claim_status: {
        Args: { p_college_ids: string[] }
        Returns: { claimed_by: string; college_id: string; registration_id: string; status: Database["public"]["Enums"]["registration_status"] }[]
      }
      decide_join_request: { Args: { p_accept: boolean; p_request_id: string }; Returns: undefined }
      mark_registration_viewed: { Args: { p_registration_id: string }; Returns: undefined }
      my_email_verified: { Args: { p_email: string }; Returns: boolean }
      my_squad_invites: { Args: { p_registration_id: string }; Returns: { code: string; created_at: string }[] }
      public_activity_feed: { Args: { p_limit?: number }; Returns: { at: string; kind: string; label: string }[] }
      public_early_bird_left: { Args: never; Returns: number }
      public_pass: {
        Args: { p_code: string }
        Returns: { college_logo_url: string | null; college_name: string; season: string; slug: string | null; status: Database["public"]["Enums"]["registration_status"] }[]
      }
      public_state_rivalry: { Args: { p_state: string }; Returns: number }
      redeem_squad_invite: { Args: { p_code: string }; Returns: string }
      request_to_join: { Args: { p_registration_id: string }; Returns: string }
      squad_invite_info: {
        Args: { p_code: string }
        Returns: { college_logo_url: string | null; college_name: string; open: boolean; season: string }[]
      }
      start_email_verification: { Args: { p_code_hash: string; p_email: string }; Returns: string }
      admin_top_inviters: {
        Args: { p_limit?: number }
        Returns: { code: string; college_name: string | null; display_name: string | null; kind: string; plays: number; registrations: number }[]
      }
      calc_prize_pool: { Args: { p_count: number }; Returns: number }
      can_read_thread: { Args: { p_thread_id: string }; Returns: boolean }
      can_write_logo: { Args: { p_name: string }; Returns: boolean }
      current_registration_season: { Args: never; Returns: string }
      create_my_registration: {
        Args: {
          p_club_logo_url: string | null
          p_club_name: string | null
          p_college_email: string | null
          p_college_id: string | null
          p_college_logo_url: string | null
          p_college_name: string | null
          p_country: Database["public"]["Enums"]["country"]
          p_email_domain: string | null
          p_league_end: string
          p_league_start: string
          p_poc_name: string
          p_poc_phone: string
          p_referral_code?: string | null
          p_registration_start: string
          p_utm_campaign?: string | null
          p_utm_content?: string | null
          p_utm_medium?: string | null
          p_utm_source?: string | null
        }
        Returns: string
      }
      find_user_id_by_email: { Args: { p_email: string }; Returns: string }
      is_admin: { Args: never; Returns: boolean }
      is_admin_writer: { Args: never; Returns: boolean }
      is_non_admin_user: { Args: never; Returns: boolean }
      is_registration_poc: { Args: { reg_id: string }; Returns: boolean }
      log_activity: {
        Args: {
          p_action: string
          p_entity: string
          p_entity_id: string
          p_field: string
          p_meta: Json
          p_new: string
          p_old: string
          p_registration_id: string
        }
        Returns: undefined
      }
      my_chat_threads: {
        Args: never
        Returns: {
          college_logo_url: string | null
          college_name: string | null
          country: Database["public"]["Enums"]["country"] | null
          kind: string
          last_body: string | null
          last_message_at: string | null
          last_sender: string | null
          registration_id: string | null
          thread_id: string
          unread: number
        }[]
      }
      merge_colleges: {
        Args: { p_duplicate: string; p_keep: string }
        Returns: Json
      }
      public_approved_colleges: {
        Args: { p_league_id: string }
        Returns: {
          city: string
          id: string
          logo_url: string
          name: string
          short_name: string
          state: string
        }[]
      }
      resubmit_my_registration: {
        Args: { p_registration_id: string }
        Returns: undefined
      }
      slugify: { Args: { p_text: string }; Returns: string }
      send_poc_notification: {
        Args: {
          p_body: string | null
          p_country?: Database["public"]["Enums"]["country"] | null
          p_registration_id?: string | null
          p_scope: string
          p_title: string
        }
        Returns: { email: string; user_id: string }[]
      }
      my_invite: { Args: { p_registration_id: string }; Returns: { code: string; plays: number; registrations: number }[] }
      new_invite_code: { Args: never; Returns: string }
      public_certificate: {
        Args: { p_id: string }
        Returns: { college_logo_url: string | null; college_name: string; id: string; issued_at: string; recipient_name: string; season: string }[]
      }
      public_college: {
        Args: { p_slug: string }
        Returns: {
          badges: string[]
          city: string | null
          club_name: string | null
          country: Database["public"]["Enums"]["country"]
          league_end: string | null
          league_start: string | null
          logo_url: string | null
          name: string
          players: number
          prize_pool: number | null
          season: string
          short_name: string | null
          slug: string
          stage: Database["public"]["Enums"]["registration_stage"]
          state: string | null
        }[]
      }
      public_college_race: {
        Args: { p_country: Database["public"]["Enums"]["country"] }
        Returns: {
          city: string | null
          logo_url: string | null
          name: string
          players: number
          prize_pool: number | null
          season: string
          short_name: string | null
          slug: string
          state: string | null
        }[]
      }
      public_home_stats: {
        Args: never
        Returns: { colleges: number; next_league_start: string | null; players: number; season: string | null }[]
      }
      public_invite: {
        Args: { p_code: string }
        Returns: { college_logo_url: string | null; college_name: string | null; college_slug: string | null; display_name: string | null; kind: string; score: number | null }[]
      }
      public_state_counts: { Args: { p_country: Database["public"]["Enums"]["country"] }; Returns: { colleges: number; state: string }[] }
      refresh_my_badges: { Args: { p_registration_id: string }; Returns: string[] }
      register_college: {
        Args: {
          p_college_city?: string
          p_college_id?: string
          p_college_name?: string
          p_college_state?: string
          p_college_type?: Database["public"]["Enums"]["college_type"]
          p_league_id: string
          p_participants?: Json
          p_poc: Json
          p_referral_code?: string
          p_team_name?: string
          p_utm_campaign?: string
          p_utm_content?: string
          p_utm_medium?: string
          p_utm_source?: string
        }
        Returns: string
      }
      top_duels_today: {
        Args: { p_limit?: number }
        Returns: { college_name: string | null; college_slug: string | null; player_name: string; score: number }[]
      }
    }
    Enums: {
      admin_role: "admin" | "viewer"
      college_type:
        | "iit"
        | "nit"
        | "iiit"
        | "bits"
        | "government"
        | "private"
        | "other"
      contact_role: "poc" | "captain" | "faculty"
      country: "india" | "usa"
      league_status: "draft" | "upcoming" | "live" | "completed"
      outreach_audience: "student_org" | "faculty" | "staff" | "organization"
      outreach_channel: "email" | "instagram" | "linkedin" | "discord" | "contact_form"
      outreach_confidence: "high" | "medium" | "low"
      outreach_contact_status:
        | "pending_review"
        | "new"
        | "drafted"
        | "approved"
        | "sent"
        | "replied"
        | "captain"
        | "closed"
        | "do_not_contact"
      outreach_contact_type:
        | "email"
        | "instagram"
        | "linkedin"
        | "discord"
        | "contact_form"
        | "office_phone"
      outreach_control: "public" | "private_nonprofit" | "for_profit"
      outreach_message_kind: "initial" | "follow_up_1" | "follow_up_2"
      outreach_message_status: "draft" | "approved" | "sent"
      outreach_institution_status:
        | "not_started"
        | "researching"
        | "contacting"
        | "captain_signed"
        | "closed"
      outreach_institution_type: "university" | "college" | "school" | "organization"
      outreach_source_type:
        | "official_site"
        | "student_org_directory"
        | "club_page"
        | "department_page"
        | "faculty_page"
        | "club_instagram"
        | "discord_invite"
        | "campus_newspaper"
        | "esports_page"
        | "other"
      payment_status: "pending" | "paid"
      prize_type: "cash" | "cash_plus_merch" | "merch_only"
      registration_stage:
        | "registration_phase"
        | "live"
        | "ended_prize_pending"
        | "ended_prize_sent"
      registration_status: "pending" | "approved" | "waitlisted" | "rejected"
      tshirt_size: "XS" | "S" | "M" | "L" | "XL" | "XXL"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      admin_role: ["admin", "viewer"],
      college_type: [
        "iit",
        "nit",
        "iiit",
        "bits",
        "government",
        "private",
        "other",
      ],
      contact_role: ["poc", "captain", "faculty"],
      country: ["india", "usa"],
      league_status: ["draft", "upcoming", "live", "completed"],
      outreach_audience: ["student_org", "faculty", "staff", "organization"],
      outreach_channel: ["email", "instagram", "linkedin", "discord", "contact_form"],
      outreach_confidence: ["high", "medium", "low"],
      outreach_contact_status: [
        "pending_review",
        "new",
        "drafted",
        "approved",
        "sent",
        "replied",
        "captain",
        "closed",
        "do_not_contact",
      ],
      outreach_contact_type: ["email", "instagram", "linkedin", "discord", "contact_form", "office_phone"],
      outreach_control: ["public", "private_nonprofit", "for_profit"],
      outreach_message_kind: ["initial", "follow_up_1", "follow_up_2"],
      outreach_message_status: ["draft", "approved", "sent"],
      outreach_institution_status: ["not_started", "researching", "contacting", "captain_signed", "closed"],
      outreach_institution_type: ["university", "college", "school", "organization"],
      outreach_source_type: [
        "official_site",
        "student_org_directory",
        "club_page",
        "department_page",
        "faculty_page",
        "club_instagram",
        "discord_invite",
        "campus_newspaper",
        "esports_page",
        "other",
      ],
      payment_status: ["pending", "paid"],
      prize_type: ["cash", "cash_plus_merch", "merch_only"],
      registration_stage: [
        "registration_phase",
        "live",
        "ended_prize_pending",
        "ended_prize_sent",
      ],
      registration_status: ["pending", "approved", "waitlisted", "rejected"],
      tshirt_size: ["XS", "S", "M", "L", "XL", "XXL"],
    },
  },
} as const
