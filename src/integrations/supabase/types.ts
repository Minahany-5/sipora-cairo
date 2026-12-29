export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      bundle_items: {
        Row: {
          bundle_id: string
          id: string
          product_id: string
          size_ml: number
        }
        ComputedFields: never
        Insert: {
          bundle_id: string
          id?: string
          product_id: string
          size_ml: number
        }
        Update: {
          bundle_id?: string
          id?: string
          product_id?: string
          size_ml?: number
        }
        Relationships: [
          {
            foreignKeyName: "bundle_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bundle_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      bundles: {
        Row: {
          created_at: string
          ends_at: string
          extra_items: string[]
          free_shipping: boolean
          id: string
          image_path: string | null
          is_active: boolean
          name: string
          price_egp: number
          quantity_sold: number
          quantity_total: number | null
          slug: string
          starts_at: string
          tagline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          extra_items?: string[]
          free_shipping?: boolean
          id?: string
          image_path?: string | null
          is_active?: boolean
          name: string
          price_egp: number
          quantity_sold?: number
          quantity_total?: number | null
          slug: string
          starts_at?: string
          tagline?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          extra_items?: string[]
          free_shipping?: boolean
          id?: string
          image_path?: string | null
          is_active?: boolean
          name?: string
          price_egp?: number
          quantity_sold?: number
          quantity_total?: number | null
          slug?: string
          starts_at?: string
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          contact: string
          created_at: string
          id: string
          is_read: boolean
          message: string
          name: string
        }
        ComputedFields: never
        Insert: {
          contact: string
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          name: string
        }
        Update: {
          contact?: string
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          name?: string
        }
        Relationships: []
      }
      game_discount_codes: {
        Row: {
          code: string
          created_at: string
          earned_points: number | null
          id: string
          percent: number
          reward_source: string
          source_session_id: string | null
          used_at: string | null
          used_order_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          earned_points?: number | null
          id?: string
          percent: number
          reward_source?: string
          source_session_id?: string | null
          used_at?: string | null
          used_order_id?: string | null
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          earned_points?: number | null
          id?: string
          percent?: number
          reward_source?: string
          source_session_id?: string | null
          used_at?: string | null
          used_order_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "game_discount_codes_source_session_id_fkey"
            columns: ["source_session_id"]
            isOneToOne: false
            referencedRelation: "spider_rush_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "game_discount_codes_used_order_id_fkey"
            columns: ["used_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          email: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      order_items: {
        Row: {
          bundle_contents: string | null
          bundle_id: string | null
          created_at: string
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          size_ml: number
          unit_price_egp: number
        }
        ComputedFields: never
        Insert: {
          bundle_contents?: string | null
          bundle_id?: string | null
          created_at?: string
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          size_ml: number
          unit_price_egp: number
        }
        Update: {
          bundle_contents?: string | null
          bundle_id?: string | null
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          size_ml?: number
          unit_price_egp?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_bundle_id_fkey"
            columns: ["bundle_id"]
            isOneToOne: false
            referencedRelation: "bundles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string
          created_at: string
          customer_name: string
          delivery_fee_egp: number
          discount_egp: number
          discount_percent: number
          id: string
          instapay_reference: string | null
          instapay_screenshot_path: string | null
          latitude: number
          longitude: number
          notes: string
          order_number: number
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          phone: string
          status: Database["public"]["Enums"]["order_status"]
          subtotal_egp: number
          total_egp: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address: string
          created_at?: string
          customer_name: string
          delivery_fee_egp: number
          discount_egp?: number
          discount_percent?: number
          id?: string
          instapay_reference?: string | null
          instapay_screenshot_path?: string | null
          latitude: number
          longitude: number
          notes?: string
          order_number?: never
          payment_method: Database["public"]["Enums"]["payment_method"]
          payment_status: Database["public"]["Enums"]["payment_status"]
          phone: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_egp: number
          total_egp: number
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          customer_name?: string
          delivery_fee_egp?: number
          discount_egp?: number
          discount_percent?: number
          id?: string
          instapay_reference?: string | null
          instapay_screenshot_path?: string | null
          latitude?: number
          longitude?: number
          notes?: string
          order_number?: never
          payment_method?: Database["public"]["Enums"]["payment_method"]
          payment_status?: Database["public"]["Enums"]["payment_status"]
          phone?: string
          status?: Database["public"]["Enums"]["order_status"]
          subtotal_egp?: number
          total_egp?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      product_reviews: {
        Row: {
          approved: boolean
          comment: string
          created_at: string
          id: string
          product_id: string
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          comment?: string
          created_at?: string
          id?: string
          product_id: string
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          approved?: boolean
          comment?: string
          created_at?: string
          id?: string
          product_id?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          color_name: string
          created_at: string
          description: string
          gallery_paths: string[]
          id: string
          image_path: string | null
          is_available: boolean
          is_visible: boolean
          name: string
          old_price_egp: number | null
          price_egp: number
          sizes_ml: number[]
          slug: string
          sort_order: number
          tile_color: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          color_name: string
          created_at?: string
          description?: string
          gallery_paths?: string[]
          id?: string
          image_path?: string | null
          is_available?: boolean
          is_visible?: boolean
          name: string
          old_price_egp?: number | null
          price_egp: number
          sizes_ml?: number[]
          slug: string
          sort_order?: number
          tile_color?: string
          updated_at?: string
        }
        Update: {
          color_name?: string
          created_at?: string
          description?: string
          gallery_paths?: string[]
          id?: string
          image_path?: string | null
          is_available?: boolean
          is_visible?: boolean
          name?: string
          old_price_egp?: number | null
          price_egp?: number
          sizes_ml?: number[]
          slug?: string
          sort_order?: number
          tile_color?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          address: string
          created_at: string
          full_name: string
          latitude: number | null
          longitude: number | null
          phone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          created_at?: string
          full_name?: string
          latitude?: number | null
          longitude?: number | null
          phone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          full_name?: string
          latitude?: number | null
          longitude?: number | null
          phone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      spider_rush_sessions: {
        Row: {
          awarded_points: number
          claimed_coins: number | null
          created_at: string
          finished_at: string | null
          id: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_points?: number
          claimed_coins?: number | null
          created_at?: string
          finished_at?: string | null
          id?: string
          started_at?: string
          user_id: string
        }
        Update: {
          awarded_points?: number
          claimed_coins?: number | null
          created_at?: string
          finished_at?: string | null
          id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      spider_rush_wallets: {
        Row: {
          points_balance: number
          points_earned_total: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          points_balance?: number
          points_earned_total?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          points_balance?: number
          points_earned_total?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      store_settings: {
        Row: {
          delivery_fee_egp: number
          id: boolean
          instagram_url: string
          instapay_number: string
          loyalty_discount_percent: number
          updated_at: string
          whatsapp_number: string
        }
        ComputedFields: never
        Insert: {
          delivery_fee_egp?: number
          id?: boolean
          instagram_url?: string
          instapay_number?: string
          loyalty_discount_percent?: number
          updated_at?: string
          whatsapp_number?: string
        }
        Update: {
          delivery_fee_egp?: number
          id?: boolean
          instagram_url?: string
          instapay_number?: string
          loyalty_discount_percent?: number
          updated_at?: string
          whatsapp_number?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_issue_game_discount: {
        Args: { _percent: number; _user_id: string }
        Returns: string
      }
      bundle_sales: {
        Args: Record<PropertyKey, never>
        Returns: {
          bundle_id: string
          revenue_egp: number
          units: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      place_order: {
        Args: {
          _address: string
          _customer_name: string
          _instapay_reference: string
          _instapay_screenshot_path: string
          _items: Json
          _latitude: number
          _longitude: number
          _notes: string
          _payment_method: Database["public"]["Enums"]["payment_method"]
          _phone: string
        }
        Returns: Json
      }
      place_order_with_game: {
        Args: {
          _address: string
          _customer_name: string
          _game_code: string
          _instapay_reference: string
          _instapay_screenshot_path: string
          _items: Json
          _latitude: number
          _longitude: number
          _notes: string
          _payment_method: Database["public"]["Enums"]["payment_method"]
          _phone: string
        }
        Returns: Json
      }
      preview_game_discount: { Args: { _code: string }; Returns: number }
      save_catalog_bundle: {
        Args: {
          _active: boolean
          _end: string
          _extra: string[]
          _free: boolean
          _id: string
          _image: string
          _items: Json
          _name: string
          _price: number
          _quantity: number
          _start: string
          _tagline: string
        }
        Returns: string
      }
      spider_rush_abandon: { Args: { _session_id: string }; Returns: boolean }
      spider_rush_admin_overview: {
        Args: Record<PropertyKey, never>
        Returns: {
          active_code: string
          active_percent: number
          customer_name: string
          email: string
          games_played: number
          last_play: string
          points_balance: number
          points_earned_total: number
          user_id: string
        }[]
      }
      spider_rush_finish: {
        Args: { _claimed_coins: number; _session_id: string }
        Returns: Json
      }
      spider_rush_start: { Args: Record<PropertyKey, never>; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
      order_status: "new" | "confirmed" | "shipped" | "delivered" | "cancelled"
      payment_method: "cash_on_delivery" | "instapay"
      payment_status:
        | "cash_on_delivery"
        | "awaiting_approval"
        | "approved"
        | "rejected"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
      order_status: ["new", "confirmed", "shipped", "delivered", "cancelled"],
      payment_method: ["cash_on_delivery", "instapay"],
      payment_status: [
        "cash_on_delivery",
        "awaiting_approval",
        "approved",
        "rejected",
      ],
    },
  },
} as const
