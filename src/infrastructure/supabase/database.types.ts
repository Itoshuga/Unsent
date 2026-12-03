export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      community_commands: {
        Row: {
          command_id: string;
          created_at: string;
          request_hash: string;
          response: NonNullable<Json>;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          command_id: string;
          created_at?: string;
          request_hash: string;
          response: NonNullable<Json>;
          user_id: string;
        };
        Update: {
          command_id?: string;
          created_at?: string;
          request_hash?: string;
          response?: NonNullable<Json>;
          user_id?: string;
        };
        Relationships: [];
      };
      community_listings: {
        Row: {
          chapter_count: number;
          completion: string;
          created_at: string;
          duration_minutes: number | null;
          enabled: boolean;
          featured: boolean;
          metadata: NonNullable<Json>;
          owner_id: string;
          release_created_at: string;
          release_id: string;
          revision: number;
          search_doc: unknown;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          chapter_count: number;
          completion: string;
          created_at?: string;
          duration_minutes?: number | null;
          enabled?: boolean;
          featured?: boolean;
          metadata: NonNullable<Json>;
          owner_id: string;
          release_created_at: string;
          release_id: string;
          revision: number;
          search_doc?: never;
          story_id: string;
        };
        Update: {
          chapter_count?: number;
          completion?: string;
          created_at?: string;
          duration_minutes?: number | null;
          enabled?: boolean;
          featured?: boolean;
          metadata?: NonNullable<Json>;
          owner_id?: string;
          release_created_at?: string;
          release_id?: string;
          revision?: number;
          search_doc?: never;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "community_listings_release_id_fkey";
            columns: ["release_id"];
            isOneToOne: false;
            referencedRelation: "story_releases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_listings_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: true;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      community_members: {
        Row: {
          created_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      community_profiles: {
        Row: {
          biography: string;
          display_name: string;
          enabled: boolean;
          handle: string;
          revision: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          biography?: string;
          display_name: string;
          enabled?: boolean;
          handle: string;
          revision: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          biography?: string;
          display_name?: string;
          enabled?: boolean;
          handle?: string;
          revision?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      community_ratings: {
        Row: {
          story_id: string;
          updated_at: string;
          user_id: string;
          value: number;
        };
        ComputedFields: never;
        Insert: {
          story_id: string;
          updated_at?: string;
          user_id: string;
          value: number;
        };
        Update: {
          story_id?: string;
          updated_at?: string;
          user_id?: string;
          value?: number;
        };
        Relationships: [
          {
            foreignKeyName: "community_ratings_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      community_shelves: {
        Row: {
          favorite: boolean;
          read_later: boolean;
          story_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          favorite?: boolean;
          read_later?: boolean;
          story_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          favorite?: boolean;
          read_later?: boolean;
          story_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "community_shelves_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      draft_chapters: {
        Row: {
          chapter_id: string;
          position: number;
          story_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          chapter_id: string;
          position: number;
          story_id: string;
          title: string;
        };
        Update: {
          chapter_id?: string;
          position?: number;
          story_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "draft_chapters_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "story_drafts";
            referencedColumns: ["story_id"];
          },
        ];
      };
      draft_characters: {
        Row: {
          character_id: string;
          definition: NonNullable<Json>;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          definition: NonNullable<Json>;
          story_id: string;
        };
        Update: {
          character_id?: string;
          definition?: NonNullable<Json>;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "draft_characters_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "story_drafts";
            referencedColumns: ["story_id"];
          },
        ];
      };
      draft_conversation_members: {
        Row: {
          character_id: string;
          conversation_id: string;
          position: number;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          character_id: string;
          conversation_id: string;
          position: number;
          story_id: string;
        };
        Update: {
          character_id?: string;
          conversation_id?: string;
          position?: number;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "draft_conversation_members_story_id_character_id_fkey";
            columns: ["story_id", "character_id"];
            isOneToOne: false;
            referencedRelation: "draft_characters";
            referencedColumns: ["story_id", "character_id"];
          },
          {
            foreignKeyName: "draft_conversation_members_story_id_conversation_id_fkey";
            columns: ["story_id", "conversation_id"];
            isOneToOne: false;
            referencedRelation: "draft_conversations";
            referencedColumns: ["story_id", "conversation_id"];
          },
        ];
      };
      draft_conversations: {
        Row: {
          conversation_id: string;
          kind: string;
          story_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          kind: string;
          story_id: string;
          title: string;
        };
        Update: {
          conversation_id?: string;
          kind?: string;
          story_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "draft_conversations_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "story_drafts";
            referencedColumns: ["story_id"];
          },
        ];
      };
      draft_scene_layouts: {
        Row: {
          layout: NonNullable<Json>;
          scene_id: string;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          layout: NonNullable<Json>;
          scene_id: string;
          story_id: string;
        };
        Update: {
          layout?: NonNullable<Json>;
          scene_id?: string;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "draft_scene_layouts_story_id_scene_id_fkey";
            columns: ["story_id", "scene_id"];
            isOneToOne: true;
            referencedRelation: "draft_scenes";
            referencedColumns: ["story_id", "scene_id"];
          },
        ];
      };
      draft_scenes: {
        Row: {
          chapter_id: string;
          graph: NonNullable<Json>;
          position: number;
          scene_id: string;
          story_id: string;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          chapter_id: string;
          graph: NonNullable<Json>;
          position: number;
          scene_id: string;
          story_id: string;
          title: string;
        };
        Update: {
          chapter_id?: string;
          graph?: NonNullable<Json>;
          position?: number;
          scene_id?: string;
          story_id?: string;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: "draft_scenes_story_id_chapter_id_fkey";
            columns: ["story_id", "chapter_id"];
            isOneToOne: false;
            referencedRelation: "draft_chapters";
            referencedColumns: ["story_id", "chapter_id"];
          },
        ];
      };
      draft_variables: {
        Row: {
          definition: NonNullable<Json>;
          story_id: string;
          variable_key: string;
        };
        ComputedFields: never;
        Insert: {
          definition: NonNullable<Json>;
          story_id: string;
          variable_key: string;
        };
        Update: {
          definition?: NonNullable<Json>;
          story_id?: string;
          variable_key?: string;
        };
        Relationships: [
          {
            foreignKeyName: "draft_variables_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "story_drafts";
            referencedColumns: ["story_id"];
          },
        ];
      };
      media_objects: {
        Row: {
          bytes: number;
          created_at: string;
          height: number;
          id: string;
          owner_id: string;
          sha256: string;
          state: string;
          storage_path: string | null;
          thumbnail_bytes: number;
          thumbnail_path: string | null;
          width: number;
        };
        ComputedFields: never;
        Insert: {
          bytes: number;
          created_at?: string;
          height: number;
          id: string;
          owner_id: string;
          sha256: string;
          state: string;
          storage_path?: never;
          thumbnail_bytes: number;
          thumbnail_path?: never;
          width: number;
        };
        Update: {
          bytes?: number;
          created_at?: string;
          height?: number;
          id?: string;
          owner_id?: string;
          sha256?: string;
          state?: string;
          storage_path?: never;
          thumbnail_bytes?: number;
          thumbnail_path?: never;
          width?: number;
        };
        Relationships: [];
      };
      player_batches: {
        Row: {
          batch_id: string;
          created_at: string;
          events: NonNullable<Json>;
          head: number;
          request_hash: string;
          run_id: string;
        };
        ComputedFields: never;
        Insert: {
          batch_id: string;
          created_at?: string;
          events: NonNullable<Json>;
          head: number;
          request_hash: string;
          run_id: string;
        };
        Update: {
          batch_id?: string;
          created_at?: string;
          events?: NonNullable<Json>;
          head?: number;
          request_hash?: string;
          run_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "player_batches_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "player_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      player_checkpoints: {
        Row: {
          control: NonNullable<Json>;
          created_at: string;
          head: number;
          run_id: string;
        };
        ComputedFields: never;
        Insert: {
          control: NonNullable<Json>;
          created_at?: string;
          head: number;
          run_id: string;
        };
        Update: {
          control?: NonNullable<Json>;
          created_at?: string;
          head?: number;
          run_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "player_checkpoints_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "player_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      player_messages: {
        Row: {
          conversation_id: string;
          message: NonNullable<Json>;
          run_id: string;
          sequence: number;
        };
        ComputedFields: never;
        Insert: {
          conversation_id: string;
          message: NonNullable<Json>;
          run_id: string;
          sequence: number;
        };
        Update: {
          conversation_id?: string;
          message?: NonNullable<Json>;
          run_id?: string;
          sequence?: number;
        };
        Relationships: [
          {
            foreignKeyName: "player_messages_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "player_runs";
            referencedColumns: ["id"];
          },
        ];
      };
      player_runs: {
        Row: {
          control: NonNullable<Json>;
          head: number;
          id: string;
          owner_id: string;
          parent_id: string | null;
          release_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          control: NonNullable<Json>;
          head: number;
          id: string;
          owner_id: string;
          parent_id?: string | null;
          release_id: string;
          updated_at?: string;
        };
        Update: {
          control?: NonNullable<Json>;
          head?: number;
          id?: string;
          owner_id?: string;
          parent_id?: string | null;
          release_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "player_runs_parent_id_fkey";
            columns: ["parent_id"];
            isOneToOne: false;
            referencedRelation: "player_runs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "player_runs_release_id_fkey";
            columns: ["release_id"];
            isOneToOne: false;
            referencedRelation: "story_releases";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      release_assets: {
        Row: {
          asset_id: string;
          release_id: string;
        };
        ComputedFields: never;
        Insert: {
          asset_id: string;
          release_id: string;
        };
        Update: {
          asset_id?: string;
          release_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "release_assets_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: false;
            referencedRelation: "media_objects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "release_assets_release_id_fkey";
            columns: ["release_id"];
            isOneToOne: false;
            referencedRelation: "story_releases";
            referencedColumns: ["id"];
          },
        ];
      };
      stories: {
        Row: {
          created_at: string;
          id: string;
          owner_id: string;
          state: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id: string;
          owner_id: string;
          state?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          owner_id?: string;
          state?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      story_assets: {
        Row: {
          alt_text: string;
          asset_id: string;
          created_at: string;
          label: string;
          rights_basis: string;
          source: string;
          state: string;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          alt_text: string;
          asset_id: string;
          created_at?: string;
          label: string;
          rights_basis: string;
          source?: string;
          state: string;
          story_id: string;
        };
        Update: {
          alt_text?: string;
          asset_id?: string;
          created_at?: string;
          label?: string;
          rights_basis?: string;
          source?: string;
          state?: string;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_assets_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: false;
            referencedRelation: "media_objects";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_assets_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_drafts: {
        Row: {
          draft_version: number;
          entry_scene_id: string | null;
          metadata: NonNullable<Json>;
          player_character_id: string;
          revision: number;
          settings: NonNullable<Json>;
          story_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          draft_version?: number;
          entry_scene_id?: string | null;
          metadata: NonNullable<Json>;
          player_character_id?: never;
          revision?: number;
          settings: NonNullable<Json>;
          story_id: string;
          updated_at?: string;
        };
        Update: {
          draft_version?: number;
          entry_scene_id?: string | null;
          metadata?: NonNullable<Json>;
          player_character_id?: never;
          revision?: number;
          settings?: NonNullable<Json>;
          story_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "draft_entry_scene_fk";
            columns: ["story_id", "entry_scene_id"];
            isOneToOne: false;
            referencedRelation: "draft_scenes";
            referencedColumns: ["story_id", "scene_id"];
          },
          {
            foreignKeyName: "draft_player_fk";
            columns: ["story_id", "player_character_id"];
            isOneToOne: false;
            referencedRelation: "draft_characters";
            referencedColumns: ["story_id", "character_id"];
          },
          {
            foreignKeyName: "story_drafts_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: true;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_releases: {
        Row: {
          command_id: string;
          content_hash: string;
          continuations: NonNullable<Json>;
          created_at: string;
          draft_revision: number;
          id: string;
          number: number;
          owner_id: string;
          request_hash: string;
          source: NonNullable<Json>;
          story_id: string;
          visibility: string;
        };
        ComputedFields: never;
        Insert: {
          command_id: string;
          content_hash: string;
          continuations?: NonNullable<Json>;
          created_at?: string;
          draft_revision: number;
          id: string;
          number: number;
          owner_id: string;
          request_hash: string;
          source: NonNullable<Json>;
          story_id: string;
          visibility: string;
        };
        Update: {
          command_id?: string;
          content_hash?: string;
          continuations?: NonNullable<Json>;
          created_at?: string;
          draft_revision?: number;
          id?: string;
          number?: number;
          owner_id?: string;
          request_hash?: string;
          source?: NonNullable<Json>;
          story_id?: string;
          visibility?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_releases_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_write_receipts: {
        Row: {
          command_id: string;
          created_at: string;
          owner_id: string;
          request_hash: string;
          result: NonNullable<Json>;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          command_id: string;
          created_at?: string;
          owner_id: string;
          request_hash: string;
          result: NonNullable<Json>;
          story_id: string;
        };
        Update: {
          command_id?: string;
          created_at?: string;
          owner_id?: string;
          request_hash?: string;
          result?: NonNullable<Json>;
          story_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      community_catalog: {
        Row: {
          chapter_count: number | null;
          completion: string | null;
          created_at: string | null;
          display_name: string | null;
          duration_minutes: number | null;
          enabled: boolean | null;
          favorite_count: number | null;
          featured: boolean | null;
          handle: string | null;
          metadata: Json | null;
          owner_id: string | null;
          player_count: number | null;
          rating: number | null;
          rating_count: number | null;
          release_created_at: string | null;
          release_id: string | null;
          release_number: number | null;
          revision: number | null;
          search_doc: unknown;
          story_id: string | null;
        };
        ComputedFields: never;
        Relationships: [
          {
            foreignKeyName: "community_listings_release_id_fkey";
            columns: ["release_id"];
            isOneToOne: false;
            referencedRelation: "story_releases";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "community_listings_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: true;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Functions: {
      begin_story_image: {
        Args: {
          p_actor: string;
          p_alt_text: string;
          p_bytes: number;
          p_command_id: string;
          p_expected_revision: number;
          p_height: number;
          p_label: string;
          p_object_id: string;
          p_rights_basis: string;
          p_sha256: string;
          p_source: string;
          p_story_id: string;
          p_thumbnail_bytes: number;
          p_width: number;
        };
        Returns: Json;
      };
      commit_player_batch: {
        Args: {
          p_actor: string;
          p_batch_id: string;
          p_control: Json;
          p_events: Json;
          p_expected: number;
          p_messages: Json;
          p_parent_id: string;
          p_release_id: string;
          p_run_id: string;
        };
        Returns: number;
      };
      commit_story_release: {
        Args: {
          p_actor: string;
          p_command_id: string;
          p_continuations: Json;
          p_hash: string;
          p_release_id: string;
          p_revision: number;
          p_source: Json;
          p_story_id: string;
          p_visibility: string;
        };
        Returns: string;
      };
      complete_image_removal: {
        Args: { p_actor: string; p_asset_id: string };
        Returns: undefined;
      };
      complete_story_deletion: {
        Args: { p_actor: string; p_story_id: string };
        Returns: undefined;
      };
      complete_story_image: {
        Args: { p_actor: string; p_asset_id: string };
        Returns: undefined;
      };
      duplicate_story: {
        Args: {
          p_command_id: string;
          p_expected_revision: number;
          p_new_story_id: string;
          p_story_id: string;
          p_title: string;
        };
        Returns: Json;
      };
      list_owned_stories: {
        Args: { p_before?: string; p_before_id?: string; p_limit?: number };
        Returns: {
          chapter_count: number;
          cover_asset_id: string;
          id: string;
          language: string;
          revision: number;
          state: string;
          title: string;
          updated_at: string;
        }[];
      };
      load_story_draft: { Args: { p_story_id: string }; Returns: Json };
      load_studio_scene: {
        Args: { p_scene_id: string; p_story_id: string };
        Returns: Json;
      };
      prepare_story_asset_removal: {
        Args: {
          p_asset_id: string;
          p_command_id: string;
          p_expected_revision: number;
          p_story_id: string;
        };
        Returns: Json;
      };
      prepare_story_deletion: {
        Args: {
          p_command_id: string;
          p_expected_revision: number;
          p_story_id: string;
        };
        Returns: Json;
      };
      read_community: {
        Args: { p_actor: string; p_request: Json };
        Returns: Json;
      };
      save_story_draft: {
        Args: {
          p_command_id: string;
          p_create?: boolean;
          p_expected_revision: number;
          p_patch: Json;
          p_story_id: string;
        };
        Returns: Json;
      };
      save_studio_scene: {
        Args: {
          p_command_id: string;
          p_expected_revision: number;
          p_graph: Json;
          p_intent_hash: string;
          p_layout: Json;
          p_scene_id: string;
          p_story_id: string;
        };
        Returns: Json;
      };
      update_story_asset: {
        Args: {
          p_alt_text: string;
          p_asset_id: string;
          p_command_id: string;
          p_expected_revision: number;
          p_label: string;
          p_rights_basis: string;
          p_source: string;
          p_story_id: string;
        };
        Returns: Json;
      };
      write_community: {
        Args: { p_actor: string; p_request: Json };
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
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
