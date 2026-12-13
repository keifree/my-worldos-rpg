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
  location: string;
  status_summary: string;
  resources: Record<string, number>;
  skills: string[];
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
      location: string;
      status_summary: string;
      resources: Array<{ key: string; value: number }>;
      skills: string[];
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
      location: string;
      status_summary: string;
      resources: Array<{ key: string; value: number }>;
      skills: string[];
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

export interface GameBootstrapResponse {
  worldLore: WorldLore;
  saveData: SaveData;
  slotsRegistry: SlotsRegistry;
  apiKeyConfigured: boolean;
  activeModel: string;
}
