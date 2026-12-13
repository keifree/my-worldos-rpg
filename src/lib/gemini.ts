import { GoogleGenAI } from "@google/genai";
import {
  FactionState,
  GeminiTurnOutput,
  GeneratedScenarioOutput,
  SaveData,
  WorldLore,
} from "@/types/game";

export const DEFAULT_MODEL = "gemini-4-hydrogen";

export function getActiveModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

export function isApiKeyConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

const STATE_PROPERTIES_SCHEMA = {
  date_time: {
    type: "string",
    description: "作中の現在日時（例: 2028年4月1日 午後、帝国暦412年 霜月3日 夕刻）。",
  },
  player: {
    type: "object",
    properties: {
      name: { type: "string" },
      location: { type: "string" },
      status_summary: { type: "string" },
      resources: {
        type: "array",
        description: "所持リソースの一覧（例: 資金, 体力, 信用度, 魔力など3〜4項目）。",
        items: {
          type: "object",
          properties: {
            key: { type: "string" },
            value: { type: "number" },
          },
          required: ["key", "value"],
        },
      },
      skills: {
        type: "array",
        items: { type: "string" },
      },
    },
    required: ["name", "location", "status_summary", "resources", "skills"],
  },
  factions: {
    type: "array",
    description: "各勢力の関係値（-100〜100）と支配状況。",
    items: {
      type: "object",
      properties: {
        name: { type: "string" },
        relation: { type: "number" },
        control: { type: "string" },
        description: { type: "string" },
      },
      required: ["name", "relation", "control", "description"],
    },
  },
  active_flags: {
    type: "array",
    description: "現在アクティブなイベントや世界法則のフラグ一覧。",
    items: { type: "string" },
  },
};

const NEWS_ARRAY_SCHEMA = {
  type: "array",
  minItems: 1,
  maxItems: 2,
  items: {
    type: "object",
    properties: {
      category: {
        type: "string",
        enum: ["NEWS", "SNS", "RUMOR"],
      },
      source: {
        type: "string",
        description: "発信元（メディア名、SNS投稿者、酒場の噂、布告など世界観に合うもの）。",
      },
      content: {
        type: "string",
        description: "ニュース・SNS・噂の本文（日本語）。",
      },
    },
    required: ["category", "source", "content"],
  },
};

const TURN_RESPONSE_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    narrative: {
      type: "string",
      description:
        "小説風の情景描写とゲームマスターとしての進行テキスト（日本語・300〜600文字程度）。",
    },
    choices: {
      type: "array",
      description: "プレイヤーに提示する性質の異なる次の行動選択肢（必ず3つ）。",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3,
    },
    updated_state: {
      type: "object",
      description: "今回の行動結果を反映した最新の世界状態。",
      properties: STATE_PROPERTIES_SCHEMA,
      required: ["date_time", "player", "factions", "active_flags"],
    },
    world_news: {
      ...NEWS_ARRAY_SCHEMA,
      description: "このターンに周辺や世界で起きた出来事・SNS反応・ニュース速報（1〜2件）。",
    },
    turn_summary: {
      type: "string",
      description: "このターンの出来事を100文字以内で要約したテキスト（長期記憶ログ用）。",
    },
  },
  required: [
    "narrative",
    "choices",
    "updated_state",
    "world_news",
    "turn_summary",
  ],
};

const SCENARIO_GENERATOR_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
    world_lore: {
      type: "object",
      properties: {
        world_name: {
          type: "string",
          description: "魅力的な世界・シナリオのタイトル（日本語）。",
        },
        gm_rules: {
          type: "string",
          description:
            "この世界専用のGM進行ルール、文体指定、判定基準（改行区切りで具体的に記述）。",
        },
        lore_entries: {
          type: "array",
          minItems: 4,
          maxItems: 6,
          description: "地理・勢力・技術/魔法・重要設定などのロアブック項目。",
          items: {
            type: "object",
            properties: {
              keyword: { type: "string" },
              category: { type: "string" },
              description: { type: "string" },
            },
            required: ["keyword", "category", "description"],
          },
        },
      },
      required: ["world_name", "gm_rules", "lore_entries"],
    },
    initial_state: {
      type: "object",
      properties: STATE_PROPERTIES_SCHEMA,
      required: ["date_time", "player", "factions", "active_flags"],
    },
    opening_news: {
      ...NEWS_ARRAY_SCHEMA,
      description: "物語開始時点の世界の情勢・噂・ニュース（2件）。",
      minItems: 2,
      maxItems: 2,
    },
    opening_narrative: {
      type: "string",
      description:
        "第1ターンの臨場感ある導入描写（日本語・400〜650文字程度）。状況・目的・最初の選択を迫るフックを含める。",
    },
    opening_choices: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3,
      description: "第1ターンでプレイヤーが取れる性質の異なる3つの初期行動案。",
    },
    turn_summary: {
      type: "string",
      description: "物語開始状況の100文字以内要約。",
    },
  },
  required: [
    "world_lore",
    "initial_state",
    "opening_news",
    "opening_narrative",
    "opening_choices",
    "turn_summary",
  ],
};

function buildTurnPrompt(
  worldLore: WorldLore,
  saveData: SaveData,
  playerAction: string
): string {
  const loreSection = {
    world_name: worldLore.world_name,
    lore_entries: worldLore.lore_entries,
  };

  const currentStateSection = {
    current_turn: saveData.turn,
    next_turn: saveData.turn + 1,
    date_time: saveData.date_time,
    player: saveData.player,
    factions: saveData.factions,
    active_flags: saveData.active_flags,
  };

  const recentSummaries = saveData.memory_summaries.slice(-15);

  const recentLogs = saveData.recent_logs.slice(-3).map((log) => ({
    turn: log.turn,
    date_time: log.date_time,
    player_action: log.player_action,
    narrative: log.narrative,
  }));

  return [
    "=== ① 世界観データ (World Lore) ===",
    JSON.stringify(loreSection, null, 2),
    "",
    "=== ② 現在の世界状態 (Current World State) ===",
    JSON.stringify(currentStateSection, null, 2),
    "",
    "=== ③ 過去ターンの要約履歴 (直近15件) ===",
    JSON.stringify(recentSummaries, null, 2),
    "",
    "=== ④ 直近3ターンの詳細ログ ===",
    JSON.stringify(recentLogs, null, 2),
    "",
    "=== ⑤ 今回のプレイヤー行動 ===",
    playerAction,
    "",
    "指示: 上記のコンテキストを踏まえ、行動の成否・代償・世界の反応を論理的に判定し、指定されたJSONスキーマに従って1ターン分の結果を返却してください。`turn_summary` は必ず100文字以内にしてください。",
  ].join("\n");
}

function extractResponseText(interaction: {
  output_text?: string;
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}): string {
  if (interaction.output_text?.trim()) {
    return interaction.output_text;
  }
  const chunks: string[] = [];
  for (const step of interaction.steps ?? []) {
    if (step.type === "model_output") {
      for (const item of step.content ?? []) {
        if (item.type === "text" && item.text) {
          chunks.push(item.text);
        }
      }
    }
  }
  return chunks.join("");
}

async function runStructuredInteraction<T>(params: {
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY が設定されていません。");
  }

  const model = getActiveModel();
  const ai = new GoogleGenAI({ apiKey });
  const supportsThinkingLevel =
    model.startsWith("gemini-4") || model.startsWith("gemini-3");

  const interaction = await ai.interactions.create({
    model,
    system_instruction: params.systemInstruction,
    input: params.input,
    store: false,
    ...(supportsThinkingLevel
      ? { generation_config: { thinking_level: "low" } }
      : {}),
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: params.schema,
    },
  });

  const rawText = extractResponseText(
    interaction as unknown as {
      output_text?: string;
      steps?: Array<{
        type?: string;
        content?: Array<{ type?: string; text?: string }>;
      }>;
    }
  );

  if (!rawText) {
    throw new Error("Gemini API からテキスト応答が返却されませんでした。");
  }

  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/, "");

  return JSON.parse(cleaned) as T;
}

export async function generateTurnOutcome(
  worldLore: WorldLore,
  saveData: SaveData,
  playerAction: string
): Promise<GeminiTurnOutput> {
  return runStructuredInteraction<GeminiTurnOutput>({
    systemInstruction: worldLore.gm_rules,
    input: buildTurnPrompt(worldLore, saveData, playerAction),
    schema: TURN_RESPONSE_SCHEMA,
  });
}

export function clampRelation(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(-100, Math.min(100, Math.round(val)));
}

export function normalizeResourcesArray(
  items: Array<{ key: string; value: number }> | undefined
): Record<string, number> {
  const result: Record<string, number> = {};
  for (const item of items ?? []) {
    if (item.key?.trim()) {
      result[item.key.trim()] = Number.isFinite(item.value) ? item.value : 0;
    }
  }
  return result;
}

export function normalizeFactionsArray(
  items:
    | Array<{
        name: string;
        relation: number;
        control: string;
        description: string;
      }>
    | undefined
): Record<string, FactionState> {
  const result: Record<string, FactionState> = {};
  for (const faction of items ?? []) {
    if (faction.name?.trim()) {
      result[faction.name.trim()] = {
        relation: clampRelation(faction.relation),
        control: faction.control || "状況不明",
        description: faction.description || "",
      };
    }
  }
  return result;
}

export async function generateScenarioBundle(params: {
  theme: string;
  protagonistHint?: string;
  tone?: string;
}): Promise<{ worldLore: WorldLore; saveData: SaveData }> {
  const systemInstruction = [
    "あなたはテーブルトークRPGおよびシミュレーションゲームの世界構築デザイナーです。",
    "ユーザーが指定したテーマに基づき、奥深く矛盾のない世界観設定（world_lore）と、今すぐプレイを始められる第1ターンの初期状態（initial_state, opening_narrative, opening_choices, opening_news）を日本語で設計してください。",
    "勢力は3つ程度、ロアエントリは4〜6件、リソースはその世界観に合った単位名（例: 所持金/資金/魔力/酸素/信用など）を3〜4個設定してください。",
  ].join("\n");

  const input = [
    `【シナリオのテーマ・舞台設定】\n${params.theme.trim()}`,
    params.protagonistHint?.trim()
      ? `【主人公のイメージ・名前指定】\n${params.protagonistHint.trim()}`
      : "【主人公のイメージ】\n舞台設定に最も映える魅力的な主人公を創作してください。",
    params.tone?.trim()
      ? `【文体・雰囲気】\n${params.tone.trim()}`
      : "【文体・雰囲気】\n没入感の高い小説調の描写で。",
  ].join("\n\n");

  const raw = await runStructuredInteraction<GeneratedScenarioOutput>({
    systemInstruction,
    input,
    schema: SCENARIO_GENERATOR_SCHEMA,
  });

  const resources = normalizeResourcesArray(raw.initial_state.player.resources);
  const factions = normalizeFactionsArray(raw.initial_state.factions);
  const choices = (raw.opening_choices ?? []).slice(0, 3);
  while (choices.length < 3) {
    choices.push("周囲の状況を慎重に観察する");
  }

  const trimmedSummary =
    raw.turn_summary.trim().length > 100
      ? `${raw.turn_summary.trim().slice(0, 97)}...`
      : raw.turn_summary.trim();

  const worldLore: WorldLore = {
    world_name: raw.world_lore.world_name.trim(),
    gm_rules: raw.world_lore.gm_rules.trim(),
    lore_entries: raw.world_lore.lore_entries ?? [],
  };

  const saveData: SaveData = {
    turn: 1,
    date_time: raw.initial_state.date_time,
    player: {
      name: raw.initial_state.player.name,
      location: raw.initial_state.player.location,
      status_summary: raw.initial_state.player.status_summary,
      resources:
        Object.keys(resources).length > 0 ? resources : { 所持金: 100, 体力: 100 },
      skills: raw.initial_state.player.skills ?? [],
    },
    factions,
    active_flags: raw.initial_state.active_flags ?? [],
    news_feed: (raw.opening_news ?? []).map((news, idx) => ({
      id: `gen-news-${idx}-${Date.now()}`,
      turn: 1,
      date_time: raw.initial_state.date_time,
      category: news.category || "NEWS",
      source: news.source || "World Feed",
      content: news.content,
    })),
    memory_summaries: [
      {
        turn: 1,
        summary: trimmedSummary,
      },
    ],
    recent_logs: [
      {
        turn: 1,
        date_time: raw.initial_state.date_time,
        player_action: "【システム初期化：物語の始まり】",
        narrative: raw.opening_narrative,
        choices,
      },
    ],
  };

  return { worldLore, saveData };
}
