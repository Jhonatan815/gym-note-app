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
      routine_days: {
        Row: {
          id: string
          user_id: string
          day_of_week: number
          title: string
          is_rest_day: boolean
        }
        Insert: {
          id?: string
          user_id: string
          day_of_week: number
          title: string
          is_rest_day?: boolean
        }
        Update: {
          id?: string
          user_id?: string
          day_of_week?: number
          title?: string
          is_rest_day?: boolean
        }
        Relationships: []
      }
      routine_exercises: {
        Row: {
          id: string
          day_id: string
          user_id: string
          name: string
          target_sets: number
          sort_order: number
        }
        Insert: {
          id?: string
          day_id: string
          user_id: string
          name: string
          target_sets: number
          sort_order: number
        }
        Update: {
          id?: string
          day_id?: string
          user_id?: string
          name?: string
          target_sets?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: 'routine_exercises_day_id_fkey'
            columns: ['day_id']
            isOneToOne: false
            referencedRelation: 'routine_days'
            referencedColumns: ['id']
          },
        ]
      }
      weight_logs: {
        Row: {
          id: string
          exercise_id: string
          user_id: string
          set_number: number
          weight_kg: number
          logged_date: string
        }
        Insert: {
          id?: string
          exercise_id: string
          user_id: string
          set_number: number
          weight_kg: number
          logged_date: string
        }
        Update: {
          id?: string
          exercise_id?: string
          user_id?: string
          set_number?: number
          weight_kg?: number
          logged_date?: string
        }
        Relationships: [
          {
            foreignKeyName: 'weight_logs_exercise_id_fkey'
            columns: ['exercise_id']
            isOneToOne: false
            referencedRelation: 'routine_exercises'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: { [_ in never]: never }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}

export type PublicTables = Database['public']['Tables']
