/**
 * Hand-written to match supabase/migrations/0001_init.sql.
 *
 * Once a real Supabase project exists, regenerate this file for accuracy:
 *   npx supabase gen types typescript --project-id <project-ref> > types/database.ts
 *
 * Keep the shape (Database -> public -> Tables -> Row/Insert/Update)
 * compatible with @supabase/supabase-js's generic client typing either way.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          user_id: string;
          name: string | null;
          email: string;
          role: "customer" | "admin";
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & {
          user_id: string;
          email: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      businesses: {
        Row: {
          id: string;
          owner_user_id: string;
          name: string;
          business_type: string | null;
          industry: string | null;
          website: string | null;
          phone: string | null;
          email: string | null;
          city: string | null;
          state: string | null;
          service_area: string | null;
          description: string | null;
          years_in_business: string | null;
          primary_service: string | null;
          additional_services: string | null;
          highest_value_service: string | null;
          ideal_customer: string | null;
          customer_age_range: string | null;
          geographic_focus: string | null;
          customer_type: "b2b" | "b2c" | "both" | null;
          common_customer_problem: string | null;
          reason_customers_choose_us: string | null;
          onboarding_completed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["businesses"]["Row"]> & {
          owner_user_id: string;
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["businesses"]["Row"]>;
        Relationships: [];
      };
      brand_profiles: {
        Row: {
          id: string;
          business_id: string;
          personality: string[];
          tone: string | null;
          phrases_to_use: string | null;
          phrases_to_avoid: string | null;
          competitor_differentiation: string | null;
          current_offers: string | null;
          seasonal_promotions: string | null;
          upcoming_events: string | null;
          priority_offering: string | null;
          desired_cta: string | null;
          primary_goals: string[];
          platform_preferences: string[];
          primary_color: string | null;
          secondary_color: string | null;
          accent_color: string | null;
          logo_path: string | null;
          secondary_logo_path: string | null;
          business_photo_path: string | null;
          messaging_preferences: Json;
          generated_marketing_summary: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["brand_profiles"]["Row"]> & {
          business_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["brand_profiles"]["Row"]>;
        Relationships: [];
      };
      onboarding_drafts: {
        Row: {
          user_id: string;
          current_step: number;
          data: Json;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["onboarding_drafts"]["Row"]> & {
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["onboarding_drafts"]["Row"]>;
        Relationships: [];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          stripe_customer_id: string;
          stripe_subscription_id: string | null;
          stripe_price_id: string | null;
          plan_id: string;
          status:
            | "incomplete"
            | "incomplete_expired"
            | "trialing"
            | "active"
            | "past_due"
            | "canceled"
            | "unpaid"
            | "paused";
          current_period_start: string | null;
          current_period_end: string | null;
          cancel_at_period_end: boolean;
          latest_invoice_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["subscriptions"]["Row"]> & {
          user_id: string;
          stripe_customer_id: string;
          plan_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["subscriptions"]["Row"]>;
        Relationships: [];
      };
      purchases: {
        Row: {
          id: string;
          user_id: string;
          stripe_customer_id: string | null;
          stripe_checkout_session_id: string | null;
          stripe_payment_intent_id: string | null;
          plan_id: string;
          amount_cents: number;
          currency: string;
          status: "pending" | "paid" | "failed" | "refunded";
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["purchases"]["Row"]> & {
          user_id: string;
          plan_id: string;
          amount_cents: number;
        };
        Update: Partial<Database["public"]["Tables"]["purchases"]["Row"]>;
        Relationships: [];
      };
      campaigns: {
        Row: {
          id: string;
          business_id: string;
          user_id: string;
          plan_id: string;
          billing_period_reference: string;
          campaign_month: string;
          title: string | null;
          strategy: Json | null;
          status:
            | "queued"
            | "analyzing"
            | "building_strategy"
            | "generating_content"
            | "generating_graphics"
            | "creating_files"
            | "complete"
            | "failed";
          generation_progress: number;
          created_at: string;
          completed_at: string | null;
        };
        Insert: Partial<Database["public"]["Tables"]["campaigns"]["Row"]> & {
          business_id: string;
          user_id: string;
          plan_id: string;
          billing_period_reference: string;
          campaign_month: string;
        };
        Update: Partial<Database["public"]["Tables"]["campaigns"]["Row"]>;
        Relationships: [];
      };
      content_items: {
        Row: {
          id: string;
          campaign_id: string;
          type: "social_post" | "video_concept" | "advertisement" | "email" | "sms" | "review_response";
          platform: string | null;
          scheduled_date: string | null;
          title: string | null;
          original_content: Json;
          edited_content: Json | null;
          metadata: Json;
          favorite: boolean;
          generation_version: number;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["content_items"]["Row"]> & {
          campaign_id: string;
          type: Database["public"]["Tables"]["content_items"]["Row"]["type"];
          original_content: Json;
        };
        Update: Partial<Database["public"]["Tables"]["content_items"]["Row"]>;
        Relationships: [];
      };
      generated_assets: {
        Row: {
          id: string;
          campaign_id: string;
          content_item_id: string | null;
          asset_type: "graphic_square" | "graphic_portrait" | "graphic_story" | "pdf_plan" | "csv_calendar" | "zip_kit";
          storage_path: string;
          dimensions: string | null;
          metadata: Json;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["generated_assets"]["Row"]> & {
          campaign_id: string;
          asset_type: Database["public"]["Tables"]["generated_assets"]["Row"]["asset_type"];
          storage_path: string;
        };
        Update: Partial<Database["public"]["Tables"]["generated_assets"]["Row"]>;
        Relationships: [];
      };
      generation_jobs: {
        Row: {
          id: string;
          campaign_id: string;
          status: "queued" | "running" | "complete" | "failed";
          current_stage: "brief" | "strategy" | "content" | "graphics" | "files" | "done";
          attempts: number;
          last_error: string | null;
          started_at: string | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["generation_jobs"]["Row"]> & {
          campaign_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["generation_jobs"]["Row"]>;
        Relationships: [];
      };
      usage_events: {
        Row: {
          id: string;
          user_id: string | null;
          campaign_id: string | null;
          event_type:
            | "signup"
            | "checkout_started"
            | "purchase_completed"
            | "subscription_started"
            | "campaign_generated"
            | "generation_failed"
            | "content_copied"
            | "asset_downloaded"
            | "content_regenerated"
            | "subscription_canceled";
          metadata: Json;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["usage_events"]["Row"]> & {
          event_type: Database["public"]["Tables"]["usage_events"]["Row"]["event_type"];
        };
        Update: Partial<Database["public"]["Tables"]["usage_events"]["Row"]>;
        Relationships: [];
      };
      stripe_events: {
        Row: {
          stripe_event_id: string;
          type: string;
          processed_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["stripe_events"]["Row"]> & {
          stripe_event_id: string;
          type: string;
        };
        Update: Partial<Database["public"]["Tables"]["stripe_events"]["Row"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
