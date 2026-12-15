import { GoogleGenAI } from "@google/genai";
import {
  FactionState,
  GeminiTurnOutput,
  GeneratedScenarioOutput,
  NewsItem,
  PlayerStartConfig,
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
      persona: {
        type: "string",
        description:
          "主人公の性格・背景・価値観・口調など（基本的に維持し、大きな心境の変化があった場合のみ更新）。",
      },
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
      inventory: {
        type: "array",
        description: "現在主人公が所持しているアイテム・装備・手掛かり品の一覧。",
        items: { type: "string" },
      },
    },
    required: [
      "name",
      "persona",
      "location",
      "status_summary",
      "resources",
      "skills",
      "inventory",
    ],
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
        "小説風の情景描写とゲームマスターとしての進行テキスト（日本語）。システム指示（gm_rules）で指定された文体・文字数・段落数・構成を厳守し、情景・NPCの台詞・心理描写を省略せず十分なボリュームで執筆すること。",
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
        "第1ターンの臨場感ある導入描写（日本語）。指定された文量・文体・文字数があればそれを最優先し、状況・目的・最初の選択を迫るフックを豊かな描写で含める。",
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

const CUSTOM_START_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: {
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
        "第1ターンの臨場感ある導入描写（日本語）。システム指示（gm_rules）に文字数・文量の指定がある場合はそれを最優先し、指定された主人公と開始状況を踏まえて豊かな描写で記述する。",
    },
    opening_choices: {
      type: "array",
      items: { type: "string" },
      minItems: 3,
      maxItems: 3,
    },
    turn_summary: {
      type: "string",
      description: "物語開始状況の100文字以内要約。",
    },
  },
  required: [
    "initial_state",
    "opening_news",
    "opening_narrative",
    "opening_choices",
    "turn_summary",
  ],
};

function extractLengthGuidance(gmRules: string): string | null {
  const segments = gmRules
    .split(/[\n。]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const matched = segments.filter((s) =>
    /(文字|字|段落|ボリューム|詳しく|長め|短め)/.test(s)
  );
  return matched.length > 0 ? matched.join("。") : null;
}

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
    player: {
      ...saveData.player,
      persona: saveData.player.persona ?? "",
      inventory: saveData.player.inventory ?? [],
    },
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

  const lengthGuidance = extractLengthGuidance(worldLore.gm_rules);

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
    lengthGuidance
      ? `【最重要：文字数・文量ルール】${lengthGuidance}。この分量指定を必ず満たすよう、場面の空気感・行動の過程・キャラクターの台詞や思考を省略せず厚めに記述してください。`
      : "",
    "指示: 上記のコンテキスト（主人公のペルソナ・スキル・所持品を含む）を踏まえ、行動の成否・代償・所持品の増減・世界の反応を論理的に判定し、指定されたJSONスキーマに従って1ターン分の結果を返却してください。`narrative` はシステム指示（gm_rules）の文体・文量ルールを厳守し、`turn_summary` は必ず100文字以内にしてください。",
  ]
    .filter(Boolean)
    .join("\n");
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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorStatusAndMessage(error: unknown): {
  status?: number;
  message: string;
} {
  if (!error || typeof error !== "object") {
    return { message: String(error ?? "") };
  }
  const errObj = error as { status?: number; message?: string };
  return {
    status: typeof errObj.status === "number" ? errObj.status : undefined,
    message: typeof errObj.message === "string" ? errObj.message : String(error),
  };
}

type TransientErrorKind = "rate_limit" | "overloaded" | null;

function classifyTransientError(error: unknown): TransientErrorKind {
  const { status, message } = getErrorStatusAndMessage(error);
  const lower = message.toLowerCase();
  if (
    status === 429 ||
    lower.includes("429") ||
    lower.includes("rate limit") ||
    lower.includes("requests per day") ||
    lower.includes("resource_exhausted") ||
    lower.includes("quota")
  ) {
    return "rate_limit";
  }
  if (
    status === 503 ||
    lower.includes("503") ||
    lower.includes("high demand") ||
    lower.includes("unavailable") ||
    lower.includes("overloaded")
  ) {
    return "overloaded";
  }
  return null;
}

function buildModelCandidates(primaryModel: string): string[] {
  const fallbacks = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
  const envFallback = process.env.GEMINI_FALLBACK_MODEL?.trim();
  const candidates = [primaryModel];
  if (envFallback && !candidates.includes(envFallback)) {
    candidates.push(envFallback);
  }
  for (const fb of fallbacks) {
    if (!candidates.includes(fb)) {
      candidates.push(fb);
    }
  }
  return candidates;
}

async function callModelOnce<T>(params: {
  ai: GoogleGenAI;
  model: string;
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
}): Promise<T> {
  const supportsThinkingLevel =
    params.model.startsWith("gemini-4") || params.model.startsWith("gemini-3");
  const hasLengthGuidance = Boolean(
    extractLengthGuidance(params.systemInstruction)
  );
  // 長文指定がある軽量モデルでも出力を出し渋らないよう、長文指定時は thinking_level を medium にする
  const thinkingLevel = hasLengthGuidance ? "medium" : "low";

  const interaction = await params.ai.interactions.create(
    {
      model: params.model,
      system_instruction: params.systemInstruction,
      input: params.input,
      store: false,
      ...(supportsThinkingLevel
        ? { generation_config: { thinking_level: thinkingLevel } }
        : {}),
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: params.schema,
      },
    },
    // SDK内部の30秒バックオフリトライを無効化し、フォールバックを即座に行う
    { maxRetries: 0 }
  );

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

async function runStructuredInteraction<T>(params: {
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  modelOverride?: string;
}): Promise<{ data: T; usedModel: string; fallbackNotice?: string }> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY が設定されていません。");
  }

  const primaryModel = params.modelOverride?.trim() || getActiveModel();
  const candidates = buildModelCandidates(primaryModel);
  const ai = new GoogleGenAI({ apiKey });

  let lastError: unknown;
  let primaryFailureKind: TransientErrorKind = null;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    // 503の一時混雑のみプライマリで1回だけリトライ、429上限時は待たずに即フォールバック
    const maxAttempts = i === 0 ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const data = await callModelOnce<T>({
          ai,
          model,
          systemInstruction: params.systemInstruction,
          input: params.input,
          schema: params.schema,
        });
        return {
          data,
          usedModel: model,
          ...(model !== primaryModel
            ? {
                fallbackNotice:
                  primaryFailureKind === "rate_limit"
                    ? `${primaryModel} が利用制限（429: 無料枠の回数上限）に達しているため、自動的に ${model} で処理しました。`
                    : `${primaryModel} が高負荷（503）のため、自動的に ${model} に切り替えて処理しました。`,
              }
            : {}),
        };
      } catch (err) {
        lastError = err;
        const kind = classifyTransientError(err);
        if (!kind) {
          throw err;
        }
        if (i === 0 && !primaryFailureKind) {
          primaryFailureKind = kind;
        }
        // 429(回数/レート上限)はリトライせず即座に別モデルへ切り替える
        if (kind === "rate_limit") {
          break;
        }
        if (attempt + 1 < maxAttempts) {
          await sleep(1000);
        }
      }
    }
  }

  const finalKind = classifyTransientError(lastError);
  if (finalKind === "rate_limit") {
    throw new Error(
      `Gemini API（${primaryModel} および代替モデル）の利用制限（429: 無料枠上限）に達しています。しばらく時間を空けて再試行してください。`
    );
  }
  if (finalKind === "overloaded") {
    throw new Error(
      `現在 Gemini API サーバー（${primaryModel} 含む）が一時的に高負荷状態です（503）。数秒〜数十秒待ってから「再試行」するか、ヘッダーの MODEL から別モデルを選択してお試しください。`
    );
  }
  throw lastError;
}

export async function generateTurnOutcome(
  worldLore: WorldLore,
  saveData: SaveData,
  playerAction: string,
  modelOverride?: string
): Promise<{
  outcome: GeminiTurnOutput;
  usedModel: string;
  fallbackNotice?: string;
}> {
  const result = await runStructuredInteraction<GeminiTurnOutput>({
    systemInstruction: worldLore.gm_rules,
    input: buildTurnPrompt(worldLore, saveData, playerAction),
    schema: TURN_RESPONSE_SCHEMA,
    modelOverride,
  });
  return {
    outcome: result.data,
    usedModel: result.usedModel,
    fallbackNotice: result.fallbackNotice,
  };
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

function formatPlayerConfigPrompt(config?: PlayerStartConfig): string {
  if (!config) {
    return "【主人公＆開始状況】\n舞台設定に最も映える魅力的な主人公と開始状況を創作してください。";
  }

  const lines: string[] = [
    "【主人公＆開始状況のユーザー指定（指定がある項目は必ず忠実に反映し、未指定の項目のみ世界観に合わせて補完すること）】",
  ];
  if (config.name?.trim()) lines.push(`- 主人公名: ${config.name.trim()}`);
  if (config.persona?.trim())
    lines.push(`- ペルソナ（性格・背景・口調）: ${config.persona.trim()}`);
  if (config.status_summary?.trim())
    lines.push(`- 初期ステータス要約: ${config.status_summary.trim()}`);
  if (config.resources && config.resources.length > 0) {
    lines.push(
      `- 初期リソース: ${config.resources
        .map((r) => `${r.key}=${r.value}`)
        .join(", ")}`
    );
  }
  if (config.skills && config.skills.length > 0) {
    lines.push(`- 初期スキル: ${config.skills.join(", ")}`);
  }
  if (config.inventory && config.inventory.length > 0) {
    lines.push(`- 初期所持品: ${config.inventory.join(", ")}`);
  }
  if (config.date_time?.trim())
    lines.push(`- 開始日時: ${config.date_time.trim()}`);
  if (config.location?.trim())
    lines.push(`- 開始場所: ${config.location.trim()}`);
  if (config.starting_situation?.trim())
    lines.push(`- 開始時の状況・導入シチュエーション: ${config.starting_situation.trim()}`);

  if (lines.length === 1) {
    lines.push("（すべてお任せ。舞台設定に合う魅力的な主人公を創作してください）");
  }
  return lines.join("\n");
}

function buildSaveDataFromGeneratedParts(params: {
  initialState: GeneratedScenarioOutput["initial_state"];
  openingNews: GeneratedScenarioOutput["opening_news"];
  openingNarrative: string;
  openingChoices: string[];
  turnSummary: string;
  playerConfig?: PlayerStartConfig;
}): SaveData {
  const { initialState, openingNews, openingNarrative, openingChoices, turnSummary, playerConfig } =
    params;

  const aiResources = normalizeResourcesArray(initialState.player.resources);
  const userResources = normalizeResourcesArray(playerConfig?.resources);
  const finalResources =
    Object.keys(userResources).length > 0
      ? userResources
      : Object.keys(aiResources).length > 0
        ? aiResources
        : { 所持金: 100, 体力: 100 };

  const factions = normalizeFactionsArray(initialState.factions);
  const choices = (openingChoices ?? []).slice(0, 3);
  while (choices.length < 3) {
    choices.push("周囲の状況を慎重に観察する");
  }

  const trimmedSummary =
    turnSummary.trim().length > 100
      ? `${turnSummary.trim().slice(0, 97)}...`
      : turnSummary.trim();

  const dateTime =
    playerConfig?.date_time?.trim() || initialState.date_time;

  const newsFeed: NewsItem[] = (openingNews ?? []).map((news, idx) => ({
    id: `gen-news-${idx}-${Date.now()}`,
    turn: 1,
    date_time: dateTime,
    category: news.category || "NEWS",
    source: news.source || "World Feed",
    content: news.content,
  }));

  return {
    turn: 1,
    date_time: dateTime,
    player: {
      name: playerConfig?.name?.trim() || initialState.player.name,
      persona:
        playerConfig?.persona?.trim() || initialState.player.persona || "",
      location:
        playerConfig?.location?.trim() || initialState.player.location,
      status_summary:
        playerConfig?.status_summary?.trim() ||
        initialState.player.status_summary,
      resources: finalResources,
      skills:
        playerConfig?.skills && playerConfig.skills.length > 0
          ? playerConfig.skills
          : initialState.player.skills ?? [],
      inventory:
        playerConfig?.inventory && playerConfig.inventory.length > 0
          ? playerConfig.inventory
          : initialState.player.inventory ?? [],
    },
    factions,
    active_flags: initialState.active_flags ?? [],
    news_feed: newsFeed,
    memory_summaries: [{ turn: 1, summary: trimmedSummary }],
    recent_logs: [
      {
        turn: 1,
        date_time: dateTime,
        player_action: "【システム初期化：物語の始まり】",
        narrative: openingNarrative,
        choices,
      },
    ],
  };
}

export async function generateScenarioBundle(params: {
  theme: string;
  tone?: string;
  playerConfig?: PlayerStartConfig;
  modelOverride?: string;
}): Promise<{
  worldLore: WorldLore;
  saveData: SaveData;
  usedModel: string;
  fallbackNotice?: string;
}> {
  const systemInstruction = [
    "あなたはテーブルトークRPGおよびシミュレーションゲームの世界構築デザイナーです。",
    "ユーザーが指定したテーマと主人公設定に基づき、奥深く矛盾のない世界観設定（world_lore）と、今すぐプレイを始められる第1ターンの初期状態（initial_state, opening_narrative, opening_choices, opening_news）を日本語で設計してください。",
    "勢力は3つ程度、ロアエントリは4〜6件、リソースはその世界観に合った単位名を3〜4個、所持品は3〜5個程度設定してください（ユーザー指定がある場合はそちらを優先してください）。",
  ].join("\n");

  const input = [
    `【シナリオのテーマ・舞台設定】\n${params.theme.trim()}`,
    params.tone?.trim()
      ? `【文体・雰囲気】\n${params.tone.trim()}`
      : "【文体・雰囲気】\n没入感の高い小説調の描写で。",
    formatPlayerConfigPrompt(params.playerConfig),
  ].join("\n\n");

  const result = await runStructuredInteraction<GeneratedScenarioOutput>({
    systemInstruction,
    input,
    schema: SCENARIO_GENERATOR_SCHEMA,
    modelOverride: params.modelOverride,
  });

  const raw = result.data;
  const worldLore: WorldLore = {
    world_name: raw.world_lore.world_name.trim(),
    gm_rules: raw.world_lore.gm_rules.trim(),
    lore_entries: raw.world_lore.lore_entries ?? [],
  };

  const saveData = buildSaveDataFromGeneratedParts({
    initialState: raw.initial_state,
    openingNews: raw.opening_news,
    openingNarrative: raw.opening_narrative,
    openingChoices: raw.opening_choices,
    turnSummary: raw.turn_summary,
    playerConfig: params.playerConfig,
  });

  return {
    worldLore,
    saveData,
    usedModel: result.usedModel,
    fallbackNotice: result.fallbackNotice,
  };
}

export async function generateCustomStartInWorld(params: {
  worldLore: WorldLore;
  referenceFactions?: Record<string, FactionState>;
  playerConfig: PlayerStartConfig;
  modelOverride?: string;
}): Promise<{ saveData: SaveData; usedModel: string; fallbackNotice?: string }> {
  const input = [
    "=== 世界観データ (World Lore) ===",
    JSON.stringify(params.worldLore, null, 2),
    "",
    params.referenceFactions
      ? `=== この世界の既存勢力参考 ===\n${JSON.stringify(params.referenceFactions, null, 2)}`
      : "",
    "",
    formatPlayerConfigPrompt(params.playerConfig),
    "",
    "指示: 上記の世界観（World Lore）の舞台・既存勢力を活かしつつ、ユーザー指定の主人公設定と開始状況から始まる第1ターンの初期状態・ニュース・導入描写・3つの選択肢を生成してください。",
  ]
    .filter(Boolean)
    .join("\n");

  const result = await runStructuredInteraction<{
    initial_state: GeneratedScenarioOutput["initial_state"];
    opening_news: GeneratedScenarioOutput["opening_news"];
    opening_narrative: string;
    opening_choices: string[];
    turn_summary: string;
  }>({
    systemInstruction: params.worldLore.gm_rules,
    input,
    schema: CUSTOM_START_SCHEMA,
    modelOverride: params.modelOverride,
  });

  const raw = result.data;
  const saveData = buildSaveDataFromGeneratedParts({
    initialState: raw.initial_state,
    openingNews: raw.opening_news,
    openingNarrative: raw.opening_narrative,
    openingChoices: raw.opening_choices,
    turnSummary: raw.turn_summary,
    playerConfig: params.playerConfig,
  });

  return {
    saveData,
    usedModel: result.usedModel,
    fallbackNotice: result.fallbackNotice,
  };
}

export function createManualCustomSaveData(params: {
  worldLore: WorldLore;
  referenceFactions?: Record<string, FactionState>;
  playerConfig: PlayerStartConfig;
  manualNarrative?: string;
}): SaveData {
  const { playerConfig, referenceFactions, worldLore, manualNarrative } = params;
  const dateTime = playerConfig.date_time?.trim() || "1日目 朝";
  const location = playerConfig.location?.trim() || `${worldLore.world_name}・開始地点`;
  const name = playerConfig.name?.trim() || "名もなき旅人";
  const resources = normalizeResourcesArray(playerConfig.resources);
  const finalResources =
    Object.keys(resources).length > 0 ? resources : { 資金: 1000, 体力: 100 };

  const narrative =
    manualNarrative?.trim() ||
    playerConfig.starting_situation?.trim() ||
    `${dateTime}、${location}。${name}としての物語がここから始まる。周囲の空気を確かめながら、最初の一歩を踏み出そう。`;

  return {
    turn: 1,
    date_time: dateTime,
    player: {
      name,
      persona: playerConfig.persona?.trim() || "",
      location,
      status_summary: playerConfig.status_summary?.trim() || "健康・平常",
      resources: finalResources,
      skills: playerConfig.skills ?? [],
      inventory: playerConfig.inventory ?? [],
    },
    factions: referenceFactions ?? {},
    active_flags: playerConfig.starting_situation?.trim()
      ? [`開始状況: ${playerConfig.starting_situation.trim()}`]
      : [],
    news_feed: [
      {
        id: `manual-news-${Date.now()}`,
        turn: 1,
        date_time: dateTime,
        category: "RUMOR",
        source: worldLore.world_name,
        content: "新たな物語が静かに動き出そうとしている。",
      },
    ],
    memory_summaries: [
      {
        turn: 1,
        summary: `${dateTime}、${name}は${location}から物語を開始した。`.slice(
          0,
          100
        ),
      },
    ],
    recent_logs: [
      {
        turn: 1,
        date_time: dateTime,
        player_action: "【システム初期化：物語の始まり】",
        narrative,
        choices: [
          "周囲の状況と周辺の人物を詳しく観察する",
          "所持品と情報を整理し、最初の目的地を決める",
          "近くにいる人物に声をかけて情報を集める",
        ],
      },
    ],
  };
}
