export interface LoreEntry {
  keyword: string;
  category?: string;
  description: string;
}

export interface WorldLore {
  world_name: string;
  gm_rules: string;
  lore_entries: LoreEntry[];
}

export interface PlayerState {
  name: string;
  persona?: string;
  location: string;
  status_summary: string;
  resources: Record<string, number>;
  skills: string[];
  inventory?: string[];
}

export interface FactionState {
  relation: number; // -100 ~ 100
  control: string;
  description: string;
}

export type NewsCategory = "NEWS" | "SNS" | "RUMOR";

export interface NewsItem {
  id: string;
  turn: number;
  date_time: string;
  category: NewsCategory;
  source: string;
  content: string;
}

export interface MemorySummary {
  turn: number;
  summary: string;
}

export interface TurnLog {
  turn: number;
  date_time: string;
  player_action: string;
  narrative: string;
  choices: string[];
}

export interface SaveData {
  turn: number;
  date_time: string;
  player: PlayerState;
  factions: Record<string, FactionState>;
  active_flags: string[];
  news_feed: NewsItem[];
  memory_summaries: MemorySummary[];
  recent_logs: TurnLog[];
}

/** Gemini API (Structured Outputs) が返却する生のスキーマ型 */
export interface GeminiTurnOutput {
  narrative: string;
  choices: string[];
  updated_state: {
    date_time: string;
    player: {
      name: string;
      persona?: string;
      location: string;
      status_summary: string;
      resources: Array<{ key: string; value: number }>;
      skills: string[];
      inventory?: string[];
    };
    factions: Array<{
      name: string;
      relation: number;
      control: string;
      description: string;
    }>;
    active_flags: string[];
  };
  world_news: Array<{
    category: NewsCategory;
    source: string;
    content: string;
  }>;
  turn_summary: string;
}

export interface SaveSlotMeta {
  id: string;
  title: string;
  world_name: string;
  turn: number;
  date_time: string;
  updatedAt: string;
}

export interface SlotsRegistry {
  activeSlotId: string;
  slots: SaveSlotMeta[];
}

export interface GeneratedScenarioOutput {
  world_lore: {
    world_name: string;
    gm_rules: string;
    lore_entries: LoreEntry[];
  };
  initial_state: {
    date_time: string;
    player: {
      name: string;
      persona?: string;
      location: string;
      status_summary: string;
      resources: Array<{ key: string; value: number }>;
      skills: string[];
      inventory?: string[];
    };
    factions: Array<{
      name: string;
      relation: number;
      control: string;
      description: string;
    }>;
    active_flags: string[];
  };
  opening_news: Array<{
    category: NewsCategory;
    source: string;
    content: string;
  }>;
  opening_narrative: string;
  opening_choices: string[];
  turn_summary: string;
}

export interface PlayerStartConfig {
  name?: string;
  persona?: string;
  status_summary?: string;
  resources?: Array<{ key: string; value: number }>;
  skills?: string[];
  inventory?: string[];
  location?: string;
  date_time?: string;
  starting_situation?: string;
}

export const RECOMMENDED_MODELS = [
  { id: "gemini-4-hydrogen", label: "gemini-4-hydrogen（標準・バランス）" },
  { id: "gemini-3.5-flash-lite", label: "gemini-3.5-flash-lite（高速・軽量）" },
  { id: "gemini-3.1-flash-lite", label: "gemini-3.1-flash-lite（超軽量）" },
] as const;

export interface GameBootstrapResponse {
  worldLore: WorldLore;
  saveData: SaveData;
  slotsRegistry: SlotsRegistry;
  apiKeyConfigured: boolean;
  activeModel: string;
}
