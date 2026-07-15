export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never;
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      graphql: {
        Args: {
          extensions?: Json;
          operationName?: string;
          query?: string;
          variables?: Json;
        };
        Returns: Json;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
  public: {
    Tables: {
      bets: {
        Row: {
          bet_day: string;
          bet_type: string;
          created_at: string;
          edge_pp: number | null;
          finish_position: number | null;
          h2h_opponent_runner_id: string | null;
          id: string;
          implied_prob: number | null;
          manual_entry: boolean;
          model_prob: number | null;
          odds: number;
          payout_cents: number | null;
          place_odds: number | null;
          race_ref: string | null;
          result: string | null;
          review_tag: string | null;
          selection_id: string | null;
          selection_name: string | null;
          settled_at: string | null;
          stake_cents: number;
          user_id: string;
        };
        Insert: {
          bet_day: string;
          bet_type?: string;
          created_at?: string;
          edge_pp?: number | null;
          finish_position?: number | null;
          h2h_opponent_runner_id?: string | null;
          id?: string;
          implied_prob?: number | null;
          manual_entry?: boolean;
          model_prob?: number | null;
          odds: number;
          payout_cents?: number | null;
          place_odds?: number | null;
          race_ref?: string | null;
          result?: string | null;
          review_tag?: string | null;
          selection_id?: string | null;
          selection_name?: string | null;
          settled_at?: string | null;
          stake_cents: number;
          user_id: string;
        };
        Update: {
          bet_day?: string;
          bet_type?: string;
          created_at?: string;
          edge_pp?: number | null;
          finish_position?: number | null;
          h2h_opponent_runner_id?: string | null;
          id?: string;
          implied_prob?: number | null;
          manual_entry?: boolean;
          model_prob?: number | null;
          odds?: number;
          payout_cents?: number | null;
          place_odds?: number | null;
          race_ref?: string | null;
          result?: string | null;
          review_tag?: string | null;
          selection_id?: string | null;
          selection_name?: string | null;
          settled_at?: string | null;
          stake_cents?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      daily_ledger: {
        Row: {
          alloc_tier1_cents: number;
          alloc_tier2_cents: number;
          bet_day: string;
          cap_breached: boolean;
          created_at: string;
          pnl_cents: number;
          repay_cents: number;
          save_cents: number;
          spend_cents: number;
          staked_cents: number;
          stop_loss_hit_at: string | null;
          units_used: number;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          alloc_tier1_cents?: number;
          alloc_tier2_cents?: number;
          bet_day: string;
          cap_breached?: boolean;
          created_at?: string;
          pnl_cents?: number;
          repay_cents?: number;
          save_cents?: number;
          spend_cents?: number;
          staked_cents?: number;
          stop_loss_hit_at?: string | null;
          units_used?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          alloc_tier1_cents?: number;
          alloc_tier2_cents?: number;
          bet_day?: string;
          cap_breached?: boolean;
          created_at?: string;
          pnl_cents?: number;
          repay_cents?: number;
          save_cents?: number;
          spend_cents?: number;
          staked_cents?: number;
          stop_loss_hit_at?: string | null;
          units_used?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      settings: {
        Row: {
          created_at: string;
          drift_threshold: number;
          id: number;
          max_units_per_day: number;
          min_edge_pp: number;
          steam_threshold: number;
          stop_loss_cents: number;
          tier1_cents: number;
          tier2_cents: number;
          timezone: string;
          unit_cents: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          drift_threshold?: number;
          id: number;
          max_units_per_day?: number;
          min_edge_pp?: number;
          steam_threshold?: number;
          stop_loss_cents?: number;
          tier1_cents?: number;
          tier2_cents?: number;
          timezone?: string;
          unit_cents?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          drift_threshold?: number;
          id?: number;
          max_units_per_day?: number;
          min_edge_pp?: number;
          steam_threshold?: number;
          stop_loss_cents?: number;
          tier1_cents?: number;
          tier2_cents?: number;
          timezone?: string;
          unit_cents?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      dashboard_today: { Args: never; Returns: Json };
      melbourne_today: { Args: never; Returns: string };
      place_bet: {
        Args: {
          p_est_prob: number;
          p_odds: number;
          p_race_ref: string;
          p_selection: string;
        };
        Returns: {
          bet_day: string;
          bet_type: string;
          created_at: string;
          edge_pp: number | null;
          finish_position: number | null;
          h2h_opponent_runner_id: string | null;
          id: string;
          implied_prob: number | null;
          manual_entry: boolean;
          model_prob: number | null;
          odds: number;
          payout_cents: number | null;
          place_odds: number | null;
          race_ref: string | null;
          result: string | null;
          review_tag: string | null;
          selection_id: string | null;
          selection_name: string | null;
          settled_at: string | null;
          stake_cents: number;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'bets';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      settle_bet: {
        Args: {
          p_bet_id: string;
          p_finish_position?: number;
          p_result: string;
          p_review_tag: string;
        };
        Returns: {
          alloc_tier1_cents: number;
          alloc_tier2_cents: number;
          bet_day: string;
          cap_breached: boolean;
          created_at: string;
          pnl_cents: number;
          repay_cents: number;
          save_cents: number;
          spend_cents: number;
          staked_cents: number;
          stop_loss_hit_at: string | null;
          units_used: number;
          updated_at: string;
          user_id: string;
        };
        SetofOptions: {
          from: '*';
          to: 'daily_ledger';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const;
