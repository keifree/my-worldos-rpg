"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Backpack,
  ChevronDown,
  ChevronUp,
  Coins,
  Loader2,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  UserPlus,
  Wand2,
  X,
} from "lucide-react";
import { PlayerStartConfig } from "@/types/game";

interface ScenarioGeneratorModalProps {
  apiKeyConfigured: boolean;
  currentWorldName: string;
  onClose: () => void;
  onGenerate: (params: {
    theme: string;
    tone: string;
    title: string;
    playerConfig: PlayerStartConfig;
  }) => Promise<void>;
  onCustomStart: (params: {
    title: string;
    useAI: boolean;
    manualNarrative: string;
    playerConfig: PlayerStartConfig;
  }) => Promise<void>;
}

const PRESET_THEMES = [
  {
    label: "⚔️ 王道ファンタジー",
    theme:
      "剣と魔法、そして古代魔導遺物が眠る辺境の交易都市。三大ギルドと領主家の勢力争いが激化する中、都市の地下迷宮で異変が起き始める。",
    name: "アレン・ヴァイス",
    persona: "実直だが借金に追われる元王国騎士。義理堅く弱者を見捨てられない性格。",
    status: "健康・金欠",
    skills: ["剣術", "魔導遺物鑑定", "危機察知"],
    inventory: ["古びた長剣", "ギルドの仮登録証", "携帯用回復薬×1"],
    resources: [
      { key: "金貨", value: 120 },
      { key: "体力", value: 100 },
      { key: "名声", value: 10 },
    ],
    tone: "王道ファンタジー小説調",
  },
  {
    label: "🚀 宇宙ステーションSF",
    theme:
      "太陽系外縁の老朽化した資源採掘ステーション。未知の量子信号を受信した直後、地球との通信が途絶し、複数の企業派閥と労働組合が対立し始める。",
    name: "レン・ハヤカワ",
    persona: "皮肉屋だが腕は確かな保守エンジニア。現場の仲間を最優先に行動する。",
    status: "軽度疲労・警戒中",
    skills: ["船外作業", "システム修復", "ゼロG機動"],
    inventory: ["多機能プラズマカッター", "保安部マスターキー（旧型）", "船内作業用端末"],
    resources: [
      { key: "クレジット", value: 500 },
      { key: "体力", value: 90 },
      { key: "酸素予備(%)", value: 100 },
    ],
    tone: "緊迫感のあるミステリー・サスペンス調",
  },
  {
    label: "🏮 大正帝都・怪異譚",
    theme:
      "ガス灯と路面電車が走る大正時代の帝都・東京。西洋化が進む一方で、怪異事件が相次ぎ、特務機関・新聞社・古き陰陽衆が裏でせめぎ合う。",
    name: "霧島 朔太郎",
    persona: "飄々とした怪異専門の三文文士兼探偵。観察眼が鋭く、古い伝承に詳しい。",
    status: "平常・徹夜明け",
    skills: ["民俗学知識", "対話術", "怪異感知"],
    inventory: ["万年筆と取材手帳", "退魔の銀懐中時計", "新聞社の腕章"],
    resources: [
      { key: "所持金(円)", value: 45 },
      { key: "体力", value: 85 },
      { key: "信用度", value: 20 },
    ],
    tone: "緊迫感のあるミステリー・サスペンス調",
  },
  {
    label: "🏫 学園AIミステリー",
    theme:
      "評価AIが生徒の進路と生活のすべてを管理する全寮制エリート学園都市。ある朝、システム上は存在しないはずの『第0委員会』からの密書が届く。",
    name: "凪原 ユウ",
    persona: "成績は目立たないが情報収集に長けた転校生。規則の裏をかくのが得意。",
    status: "健康・観察中",
    skills: ["暗号解読", "人間観察", "電子工作"],
    inventory: ["差出人不明の密書", "改造生徒証ICカード", "録音機能付きペン"],
    resources: [
      { key: "学園ポイント", value: 300 },
      { key: "体力", value: 100 },
      { key: "AI評価値", value: 50 },
    ],
    tone: "軽快・テンポ重視の冒険譚",
  },
];

const TONE_OPTIONS = [
  "ハードボイルド・現実的",
  "王道ファンタジー小説調",
  "緊迫感のあるミステリー・サスペンス調",
  "軽快・テンポ重視の冒険譚",
];

function TagListEditor({
  label,
  icon,
  items,
  placeholder,
  disabled,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  items: string[];
  placeholder: string;
  disabled: boolean;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");

  const addItem = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (!items.includes(trimmed)) {
      onChange([...items, trimmed]);
    }
    setDraft("");
  };

  return (
    <div className="space-y-1.5">
      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
        {icon}
        <span>{label}</span>
      </label>
      <div className="flex gap-1.5">
        <input
          type="text"
          disabled={disabled}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addItem();
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
        />
        <button
          type="button"
          disabled={disabled || !draft.trim()}
          onClick={addItem}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:border-cyan-500/60 hover:text-cyan-200 disabled:opacity-40"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>追加</span>
        </button>
      </div>
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {items.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
            >
              <span>{item}</span>
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChange(items.filter((_, i) => i !== idx))}
                className="text-slate-500 hover:text-rose-400"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function ScenarioGeneratorModal({
  apiKeyConfigured,
  currentWorldName,
  onClose,
  onGenerate,
  onCustomStart,
}: ScenarioGeneratorModalProps) {
  const [mode, setMode] = useState<"generate" | "custom_start">("generate");

  // シナリオ生成設定
  const [theme, setTheme] = useState("");
  const [tone, setTone] = useState(TONE_OPTIONS[0]);
  const [slotTitle, setSlotTitle] = useState("");

  // 共通の主人公＆開始状況設定
  const [showPlayerDetail, setShowPlayerDetail] = useState(true);
  const [name, setName] = useState("");
  const [persona, setPersona] = useState("");
  const [statusSummary, setStatusSummary] = useState("");
  const [resources, setResources] = useState<Array<{ key: string; value: number }>>(
    []
  );
  const [skills, setSkills] = useState<string[]>([]);
  const [inventory, setInventory] = useState<string[]>([]);
  const [dateTime, setDateTime] = useState("");
  const [location, setLocation] = useState("");
  const [startingSituation, setStartingSituation] = useState("");

  // カスタム開始モード用
  const [useAIForCustomStart, setUseAIForCustomStart] = useState(apiKeyConfigured);
  const [manualNarrative, setManualNarrative] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyPreset = (preset: (typeof PRESET_THEMES)[number]) => {
    setTheme(preset.theme);
    setTone(preset.tone);
    setName(preset.name);
    setPersona(preset.persona);
    setStatusSummary(preset.status);
    setSkills(preset.skills);
    setInventory(preset.inventory);
    setResources(preset.resources);
    setShowPlayerDetail(true);
  };

  const addResourceRow = () => {
    setResources((prev) => [...prev, { key: "", value: 0 }]);
  };

  const updateResourceRow = (
    index: number,
    field: "key" | "value",
    val: string
  ) => {
    setResources((prev) =>
      prev.map((row, idx) =>
        idx === index
          ? {
              ...row,
              [field]: field === "value" ? Number(val) || 0 : val,
            }
          : row
      )
    );
  };

  const buildPlayerConfig = (): PlayerStartConfig => ({
    name: name.trim() || undefined,
    persona: persona.trim() || undefined,
    status_summary: statusSummary.trim() || undefined,
    resources: resources.filter((r) => r.key.trim()),
    skills,
    inventory,
    date_time: dateTime.trim() || undefined,
    location: location.trim() || undefined,
    starting_situation: startingSituation.trim() || undefined,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);

    try {
      const playerConfig = buildPlayerConfig();
      if (mode === "generate") {
        if (!theme.trim()) {
          throw new Error("シナリオのテーマ・舞台設定を入力してください。");
        }
        await onGenerate({
          theme: theme.trim(),
          tone,
          title: slotTitle.trim(),
          playerConfig,
        });
      } else {
        await onCustomStart({
          title: slotTitle.trim(),
          useAI: useAIForCustomStart && apiKeyConfigured,
          manualNarrative: manualNarrative.trim(),
          playerConfig,
        });
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "新規開始処理に失敗しました。"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const playerSetupFields = (
    <div className="space-y-3.5 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300">
            主人公名
          </label>
          <input
            type="text"
            disabled={isSubmitting}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              mode === "generate" ? "空欄ならAIが自動命名" : "例：レイ・アークライト"
            }
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300">
            初期ステータス要約
          </label>
          <input
            type="text"
            disabled={isSubmitting}
            value={statusSummary}
            onChange={(e) => setStatusSummary(e.target.value)}
            placeholder="例：健康・警戒中 / 軽傷・逃亡中"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-300">
          ペルソナ（性格・背景・口調・行動信条）
        </label>
        <textarea
          rows={2}
          disabled={isSubmitting}
          value={persona}
          onChange={(e) => setPersona(e.target.value)}
          placeholder="例：冷静で皮肉屋な元治安局員。弱者は見捨てないが、対価のない仕事は引き受けない。"
          className="worldos-scroll w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
        />
      </div>

      {/* 初期リソース */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            <span>初期リソース・能力値（空なら自動設定）</span>
          </label>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={addResourceRow}
            className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-cyan-300 hover:border-cyan-500/60"
          >
            <Plus className="h-3 w-3" />
            <span>項目追加</span>
          </button>
        </div>
        {resources.length > 0 && (
          <div className="space-y-1.5">
            {resources.map((row, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  disabled={isSubmitting}
                  value={row.key}
                  onChange={(e) => updateResourceRow(idx, "key", e.target.value)}
                  placeholder="項目名（例：資金、体力、魔力）"
                  className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
                <input
                  type="number"
                  disabled={isSubmitting}
                  value={row.value}
                  onChange={(e) =>
                    updateResourceRow(idx, "value", e.target.value)
                  }
                  className="w-24 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-xs text-slate-100 focus:border-cyan-500 focus:outline-none"
                />
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() =>
                    setResources((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="rounded p-1 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* スキル & 所持品 */}
      <div className="grid gap-3 sm:grid-cols-2">
        <TagListEditor
          label="初期スキル / 特性"
          icon={<Sparkles className="h-3.5 w-3.5 text-cyan-400" />}
          items={skills}
          placeholder="スキル名を入力して追加"
          disabled={isSubmitting}
          onChange={setSkills}
        />
        <TagListEditor
          label="初期所持品 / 装備"
          icon={<Backpack className="h-3.5 w-3.5 text-emerald-400" />}
          items={inventory}
          placeholder="所持品名を入力して追加"
          disabled={isSubmitting}
          onChange={setInventory}
        />
      </div>

      {/* 開始時の場所・日時・状況 */}
      <div className="grid gap-3 sm:grid-cols-2 pt-1">
        <div className="space-y-1">
          <label className="flex items-center gap-1 text-xs font-semibold text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-emerald-400" />
            <span>開始場所（任意）</span>
          </label>
          <input
            type="text"
            disabled={isSubmitting}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="例：第7区画の廃倉庫"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-300">
            開始日時（任意）
          </label>
          <input
            type="text"
            disabled={isSubmitting}
            value={dateTime}
            onChange={(e) => setDateTime(e.target.value)}
            placeholder="例：2028年4月10日 深夜"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-semibold text-slate-300">
          開始時の状況・導入シチュエーション（任意）
        </label>
        <textarea
          rows={2}
          disabled={isSubmitting}
          value={startingSituation}
          onChange={(e) => setStartingSituation(e.target.value)}
          placeholder="例：謎の人物からの極秘依頼を受け、追手から逃れて雨の路地裏へ逃げ込んだところから開始。"
          className="worldos-scroll w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
        />
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-cyan-500/35 bg-slate-900 shadow-2xl">
        {/* ヘッダー */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-cyan-300">
              {mode === "generate" ? (
                <Wand2 className="h-4 w-4" />
              ) : (
                <UserPlus className="h-4 w-4" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                新規シナリオ / 主人公＆開始設定
              </h2>
              <p className="text-xs text-slate-400">
                世界・主人公のペルソナ・ステータス・スキル・所持品・開始状況を設定して新スロットを開始します
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* モード切替タブ */}
        <div className="grid grid-cols-2 gap-2 border-b border-slate-800 bg-slate-950/60 px-5 py-2.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setMode("generate")}
            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              mode === "generate"
                ? "border-cyan-500/60 bg-cyan-950/50 text-cyan-200"
                : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200"
            }`}
          >
            <Wand2 className="h-3.5 w-3.5" />
            <span>AIで新しい世界ごと生成</span>
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setMode("custom_start")}
            className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
              mode === "custom_start"
                ? "border-emerald-500/60 bg-emerald-950/50 text-emerald-200"
                : "border-slate-800 bg-slate-900/60 text-slate-400 hover:text-slate-200"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>現在の世界（{currentWorldName}）で新主人公を開始</span>
          </button>
        </div>

        {/* フォーム */}
        <form
          onSubmit={handleSubmit}
          className="worldos-scroll flex-1 space-y-4 overflow-y-auto p-5"
        >
          {!apiKeyConfigured && (mode === "generate" || useAIForCustomStart) && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/40 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Gemini API キーが未設定のためAI生成は実行できません。`.env.local` にキーを設定するか、「現在の世界で新主人公を開始」から手動導入モードをご利用ください。
              </span>
            </div>
          )}

          {mode === "generate" && (
            <>
              {/* プリセット */}
              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-300">
                  クイックプリセット（世界観＋主人公サンプルを下書き反映）
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {PRESET_THEMES.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => applyPreset(preset)}
                      className="rounded-md border border-slate-700 bg-slate-950/80 px-2.5 py-1.5 text-xs text-slate-200 transition hover:border-cyan-500/60 hover:bg-cyan-950/40 hover:text-cyan-100 disabled:opacity-50"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* テーマ */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  シナリオのテーマ・舞台設定{" "}
                  <span className="text-rose-400">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  disabled={isSubmitting}
                  value={theme}
                  onChange={(e) => setTheme(e.target.value)}
                  placeholder="例：中世ダークファンタジー。帝国が崩壊し魔導技術が暴走した辺境の港町で、対立するギルドと教会勢力の狭間で生き延びる物語。"
                  className="worldos-scroll w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
                />
              </div>

              {/* 文体・トーン */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  文体・雰囲気
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {TONE_OPTIONS.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setTone(opt)}
                      className={`rounded-lg border px-3 py-1.5 text-left text-xs transition ${
                        tone === opt
                          ? "border-cyan-500/70 bg-cyan-950/50 font-semibold text-cyan-200"
                          : "border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-slate-500"
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* スロット名 */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              セーブスロット名（任意）
            </label>
            <input
              type="text"
              disabled={isSubmitting}
              value={slotTitle}
              onChange={(e) => setSlotTitle(e.target.value)}
              placeholder="空欄なら世界名・主人公名から自動命名"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
            />
          </div>

          {/* 主人公＆開始状況設定 */}
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setShowPlayerDetail((prev) => !prev)}
              className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-950/80 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:border-cyan-500/40"
            >
              <span>
                主人公＆開始状況の詳細設定（名前・ペルソナ・ステータス・スキル・所持品）
              </span>
              {showPlayerDetail ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
            {showPlayerDetail && playerSetupFields}
          </div>

          {/* カスタム開始モードの導入方式 */}
          {mode === "custom_start" && (
            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
              <p className="text-xs font-semibold text-slate-300">
                第1ターンの導入シーン作成方法
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={!apiKeyConfigured || isSubmitting}
                  onClick={() => setUseAIForCustomStart(true)}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition disabled:opacity-40 ${
                    useAIForCustomStart && apiKeyConfigured
                      ? "border-emerald-500/60 bg-emerald-950/40 text-emerald-200"
                      : "border-slate-700 bg-slate-900 text-slate-400"
                  }`}
                >
                  <div className="font-semibold">AIで導入・選択肢を生成</div>
                  <div className="mt-0.5 text-[11px] opacity-80">
                    世界観と主人公設定からTurn 1を自動執筆
                  </div>
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setUseAIForCustomStart(false)}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
                    !useAIForCustomStart || !apiKeyConfigured
                      ? "border-cyan-500/60 bg-cyan-950/40 text-cyan-200"
                      : "border-slate-700 bg-slate-900 text-slate-400"
                  }`}
                >
                  <div className="font-semibold">手動で開始（API消費ゼロ）</div>
                  <div className="mt-0.5 text-[11px] opacity-80">
                    開始状況や手入力の導入文から即スタート
                  </div>
                </button>
              </div>

              {(!useAIForCustomStart || !apiKeyConfigured) && (
                <div className="space-y-1 pt-1">
                  <label className="text-xs font-semibold text-slate-300">
                    第1ターンの導入描写（任意・空欄なら開始状況から自動組立）
                  </label>
                  <textarea
                    rows={3}
                    disabled={isSubmitting}
                    value={manualNarrative}
                    onChange={(e) => setManualNarrative(e.target.value)}
                    placeholder="最初のシーンの文章を自分で書きたい場合に入力してください..."
                    className="worldos-scroll w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* フッターボタン */}
          <div className="flex items-center justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={
                isSubmitting ||
                (mode === "generate" && (!theme.trim() || !apiKeyConfigured))
              }
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>構築中...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>
                    {mode === "generate"
                      ? "新世界を生成して開始"
                      : "この主人公設定で開始"}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
