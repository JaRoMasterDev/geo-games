
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "hidden_accounts": {
                  Row: {
                    "hidden_at": string,"mark": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hidden_at"?: string,"mark": string
                  }
                  Update: {
                    "hidden_at"?: string,"mark"?: string
                  }
                  Relationships: [
                    
                  ]
                },"maps": {
                  Row: {
                    "ids": (string)[],"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ids": (string)[],"slug": string
                  }
                  Update: {
                    "ids"?: (string)[],"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"hidden": boolean,"id": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"hidden"?: boolean,"id": string,"username": string
                  }
                  Update: {
                    "created_at"?: string,"hidden"?: boolean,"id"?: string,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rounds": {
                  Row: {
                    "easy": boolean,"first": number | null,"first_ids": (string)[],"game": string,"id": number,"later_ids": (string)[],"map": string,"missed_ids": (string)[],"ms": number,"played_at": string,"scope": string,"total": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "easy"?: boolean,"first"?: never,"first_ids": (string)[],"game": string,"id"?: never,"later_ids": (string)[],"map": string,"missed_ids": (string)[],"ms": number,"played_at"?: string,"scope": string,"total"?: never,"user_id": string
                  }
                  Update: {
                    "easy"?: boolean,"first"?: never,"first_ids"?: (string)[],"game"?: string,"id"?: never,"later_ids"?: (string)[],"map"?: string,"missed_ids"?: (string)[],"ms"?: number,"played_at"?: string,"scope"?: string,"total"?: never,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rounds_map_fkey"
      columns: ["map"]
isOneToOne: false
      referencedRelation: "maps"
      referencedColumns: ["slug"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "account_marks":
{ Args: { "p_user": string }; Returns: string[]
                           },
"leaderboard":
{ Args: { "p_easy": boolean,"p_game": string,"p_map": string,"p_max"?: number,"p_period": string }; Returns: {
              "first": number,"me": boolean,"ms": number,"played_at": string,"players": number,"rank": number,"total": number,"username": string
            }[]
                           },
"my_countries":
{ Args: { "p_game"?: string }; Returns: {
              "asked": number,"first": number,"id": string,"later": number,"missed": number
            }[]
                           },
"my_totals":
{ Args: Record<PropertyKey, never>; Returns: {
              "asked": number,"best_at": string,"best_first": number,"best_ms": number,"best_total": number,"easy": boolean,"first": number,"game": string,"map": string,"ms": number,"rounds": number,"training": number
            }[]
                           },
"set_username":
{ Args: { "p_username": string }; Returns: string
                           },
"submit_round":
{ Args: { "p_easy": boolean,"p_first": (string)[],"p_game": string,"p_later": (string)[],"p_map": string,"p_missed": (string)[],"p_ms": number,"p_scope": string }; Returns: number
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
