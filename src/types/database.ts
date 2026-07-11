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
    PostgrestVersion: '14.5'
  }
  public: {
    Tables: {
      actions: {
        Row: {
          confidence: number | null
          created_at: string
          explanation: string
          id: string
          notification_recipient: string | null
          notified_at: string | null
          parcel_id: string
          run_id: string
          scheduled_for: string | null
          status: Database['public']['Enums']['action_status']
          type: Database['public']['Enums']['decision']
          updated_at: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string
          explanation: string
          id?: string
          notification_recipient?: string | null
          notified_at?: string | null
          parcel_id: string
          run_id: string
          scheduled_for?: string | null
          status?: Database['public']['Enums']['action_status']
          type: Database['public']['Enums']['decision']
          updated_at?: string
        }
        Update: {
          confidence?: number | null
          created_at?: string
          explanation?: string
          id?: string
          notification_recipient?: string | null
          notified_at?: string | null
          parcel_id?: string
          run_id?: string
          scheduled_for?: string | null
          status?: Database['public']['Enums']['action_status']
          type?: Database['public']['Enums']['decision']
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'actions_parcel_id_fkey'
            columns: ['parcel_id']
            isOneToOne: false
            referencedRelation: 'parcels'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'actions_run_id_fkey'
            columns: ['run_id']
            isOneToOne: false
            referencedRelation: 'runs'
            referencedColumns: ['id']
          },
        ]
      }
      evaluations: {
        Row: {
          actual_decision: Database['public']['Enums']['decision'] | null
          created_at: string
          definition_key: string
          expected_decision: Database['public']['Enums']['decision']
          farm_id: string
          id: string
          input: Json
          name: string
          passed: boolean
          run_id: string | null
          user_id: string | null
          version: string
        }
        Insert: {
          actual_decision?: Database['public']['Enums']['decision'] | null
          created_at?: string
          definition_key: string
          expected_decision: Database['public']['Enums']['decision']
          farm_id: string
          id?: string
          input: Json
          name: string
          passed?: boolean
          run_id?: string | null
          user_id?: string | null
          version: string
        }
        Update: {
          actual_decision?: Database['public']['Enums']['decision'] | null
          created_at?: string
          definition_key?: string
          expected_decision?: Database['public']['Enums']['decision']
          farm_id?: string
          id?: string
          input?: Json
          name?: string
          passed?: boolean
          run_id?: string | null
          user_id?: string | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: 'evaluations_farm_id_fkey'
            columns: ['farm_id']
            isOneToOne: false
            referencedRelation: 'farms'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'evaluations_run_id_fkey'
            columns: ['run_id']
            isOneToOne: false
            referencedRelation: 'runs'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'evaluations_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      farm_members: {
        Row: {
          created_at: string
          farm_id: string
          role: Database['public']['Enums']['member_role']
          user_id: string
        }
        Insert: {
          created_at?: string
          farm_id: string
          role?: Database['public']['Enums']['member_role']
          user_id: string
        }
        Update: {
          created_at?: string
          farm_id?: string
          role?: Database['public']['Enums']['member_role']
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'farm_members_farm_id_fkey'
            columns: ['farm_id']
            isOneToOne: false
            referencedRelation: 'farms'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'farm_members_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
      farms: {
        Row: {
          created_at: string
          id: string
          location: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          location: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          location?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      parcels: {
        Row: {
          crop: string
          farm_id: string
          forecast_rain_mm: number | null
          forecast_temperature_c: number | null
          id: string
          last_irrigated_at: string | null
          maximum_moisture: number
          minimum_moisture: number
          moisture: number | null
          name: string
          previous_moisture: number | null
          previous_reading_at: string | null
          updated_at: string
        }
        Insert: {
          crop: string
          farm_id: string
          forecast_rain_mm?: number | null
          forecast_temperature_c?: number | null
          id?: string
          last_irrigated_at?: string | null
          maximum_moisture: number
          minimum_moisture: number
          moisture?: number | null
          name: string
          previous_moisture?: number | null
          previous_reading_at?: string | null
          updated_at?: string
        }
        Update: {
          crop?: string
          farm_id?: string
          forecast_rain_mm?: number | null
          forecast_temperature_c?: number | null
          id?: string
          last_irrigated_at?: string | null
          maximum_moisture?: number
          minimum_moisture?: number
          moisture?: number | null
          name?: string
          previous_moisture?: number | null
          previous_reading_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'parcels_farm_id_fkey'
            columns: ['farm_id']
            isOneToOne: false
            referencedRelation: 'farms'
            referencedColumns: ['id']
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          id: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      run_steps: {
        Row: {
          agent: Database['public']['Enums']['agent_name']
          completed_at: string | null
          created_at: string
          estimated_cost: number | null
          evidence: Json
          id: string
          input: Json
          latency_ms: number | null
          output: Json
          parent_step_id: string | null
          run_id: string
          started_at: string | null
          status: Database['public']['Enums']['step_status']
        }
        Insert: {
          agent: Database['public']['Enums']['agent_name']
          completed_at?: string | null
          created_at?: string
          estimated_cost?: number | null
          evidence?: Json
          id?: string
          input?: Json
          latency_ms?: number | null
          output?: Json
          parent_step_id?: string | null
          run_id: string
          started_at?: string | null
          status?: Database['public']['Enums']['step_status']
        }
        Update: {
          agent?: Database['public']['Enums']['agent_name']
          completed_at?: string | null
          created_at?: string
          estimated_cost?: number | null
          evidence?: Json
          id?: string
          input?: Json
          latency_ms?: number | null
          output?: Json
          parent_step_id?: string | null
          run_id?: string
          started_at?: string | null
          status?: Database['public']['Enums']['step_status']
        }
        Relationships: [
          {
            foreignKeyName: 'run_steps_parent_same_run_fkey'
            columns: ['parent_step_id', 'run_id']
            isOneToOne: false
            referencedRelation: 'run_steps'
            referencedColumns: ['id', 'run_id']
          },
          {
            foreignKeyName: 'run_steps_run_id_fkey'
            columns: ['run_id']
            isOneToOne: false
            referencedRelation: 'runs'
            referencedColumns: ['id']
          },
        ]
      }
      runs: {
        Row: {
          completed_at: string | null
          created_at: string
          estimated_cost: number | null
          farm_id: string
          final_decision: Database['public']['Enums']['decision'] | null
          id: string
          latency_ms: number | null
          parcel_id: string | null
          plan: Json
          request: string
          started_at: string
          status: Database['public']['Enums']['run_status']
          user_id: string
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          estimated_cost?: number | null
          farm_id: string
          final_decision?: Database['public']['Enums']['decision'] | null
          id?: string
          latency_ms?: number | null
          parcel_id?: string | null
          plan?: Json
          request: string
          started_at?: string
          status?: Database['public']['Enums']['run_status']
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          estimated_cost?: number | null
          farm_id?: string
          final_decision?: Database['public']['Enums']['decision'] | null
          id?: string
          latency_ms?: number | null
          parcel_id?: string | null
          plan?: Json
          request?: string
          started_at?: string
          status?: Database['public']['Enums']['run_status']
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'runs_farm_id_fkey'
            columns: ['farm_id']
            isOneToOne: false
            referencedRelation: 'farms'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'runs_parcel_id_fkey'
            columns: ['parcel_id']
            isOneToOne: false
            referencedRelation: 'parcels'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'runs_user_id_fkey'
            columns: ['user_id']
            isOneToOne: false
            referencedRelation: 'profiles'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_run_step: {
        Args: {
          p_agent: Database['public']['Enums']['agent_name']
          p_input?: Json
          p_parent_step_id?: string
          p_run_id: string
        }
        Returns: string
      }
      complete_run: {
        Args: {
          p_actions?: Json
          p_estimated_cost?: number
          p_final_decision: Database['public']['Enums']['decision']
          p_latency_ms?: number
          p_run_id: string
          p_status: Database['public']['Enums']['run_status']
        }
        Returns: undefined
      }
      complete_run_step: {
        Args: {
          p_estimated_cost?: number
          p_evidence?: Json
          p_latency_ms?: number
          p_output?: Json
          p_status: Database['public']['Enums']['step_status']
          p_step_id: string
        }
        Returns: undefined
      }
      create_run: {
        Args: {
          p_parcel_id?: string
          p_plan?: Json
          p_request: string
          p_steps?: Json
        }
        Returns: string
      }
      ensure_shared_farm_membership: {
        Args: { p_name: string }
        Returns: string
      }
      record_evaluation: {
        Args: {
          p_actual_decision: Database['public']['Enums']['decision']
          p_definition_key: string
          p_run_id?: string
          p_version: string
        }
        Returns: string
      }
    }
    Enums: {
      action_status: 'pending' | 'completed' | 'failed'
      agent_name:
        | 'farm_manager'
        | 'parcel_analyst'
        | 'weather_analyst'
        | 'irrigation_specialist'
        | 'operations_agent'
      decision: 'regar' | 'esperar' | 'no_regar' | 'escalar'
      member_role: 'technician'
      run_status: 'pending' | 'running' | 'completed' | 'failed'
      step_status: 'pending' | 'running' | 'completed' | 'failed'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      action_status: ['pending', 'completed', 'failed'],
      agent_name: [
        'farm_manager',
        'parcel_analyst',
        'weather_analyst',
        'irrigation_specialist',
        'operations_agent',
      ],
      decision: ['regar', 'esperar', 'no_regar', 'escalar'],
      member_role: ['technician'],
      run_status: ['pending', 'running', 'completed', 'failed'],
      step_status: ['pending', 'running', 'completed', 'failed'],
    },
  },
} as const
