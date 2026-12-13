"use client";

import { useState } from "react";
import { AlertTriangle, Loader2, Sparkles, Wand2, X } from "lucide-react";

interface ScenarioGeneratorModalProps {
  apiKeyConfigured: boolean;
  onClose: () => void;
  onGenerate: (params: {
    theme: string;
    protagonistHint: string;
    tone: string;
    title: string;
  }) => Promise<void>;
}

const PRESET_THEMES = [
  {
    label: "⚔️ 王道ファンタジー",
    theme:
      "剣と魔法、そして古代魔導遺物が眠る辺境の交易都市。三大ギルドと領主家の勢力争いが激化する中、都市の地下迷宮で異変が起き始める。",
    protagonist: "腕利きだが借金まみれの元騎士・アレン",
    tone: "王道ファンタジー小説調",
  },
  {
    label: "🚀 宇宙ステーションSF",
    theme:
      "太陽系外縁の老朽化した資源採掘ステーション。未知の量子信号を受信した直後、地球との通信が途絶し、複数の企業派閥と労働組合が対立し始める。",
    protagonist: "孤立無援の保守エンジニア",
    tone: "緊迫感のあるハードSF・サスペンス調",
  },
  {
    label: "🏮 大正帝都・怪異譚",
    theme:
      "ガス灯と路面電車が走る大正時代の帝都・東京。西洋化が進む一方で、怪異事件が相次ぎ、特務機関・新聞社・古き陰陽衆が裏でせめぎ合う。",
    protagonist: "怪異専門の三文文士兼探偵",
    tone: "妖しく情緒ある和風ミステリー調",
  },
  {
    label: "🏫 学園AIミステリー",
    theme:
      "評価AIが生徒の進路と生活のすべてを管理する全寮制エリート学園都市。ある朝、システム上は存在しないはずの『第0委員会』からの密書が届く。",
    protagonist: "平穏を装う観察眼の鋭い転校生",
    tone: "軽快かつスリリングな現代サスペンス調",
  },
];

const TONE_OPTIONS = [
  "ハードボイルド・現実的",
  "王道ファンタジー小説調",
  "緊迫感のあるミステリー・サスペンス調",
  "軽快・テンポ重視の冒険譚",
];

export function ScenarioGeneratorModal({
  apiKeyConfigured,
  onClose,
  onGenerate,
}: ScenarioGeneratorModalProps) {
  const [theme, setTheme] = useState("");
  const [protagonistHint, setProtagonistHint] = useState("");
  const [tone, setTone] = useState(TONE_OPTIONS[0]);
  const [title, setTitle] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyPreset = (preset: (typeof PRESET_THEMES)[number]) => {
    setTheme(preset.theme);
    setProtagonistHint(preset.protagonist);
    setTone(preset.tone);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!theme.trim() || isGenerating) return;
    setError(null);
    setIsGenerating(true);
    try {
      await onGenerate({
        theme: theme.trim(),
        protagonistHint: protagonistHint.trim(),
        tone,
        title: title.trim(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "シナリオの自動生成に失敗しました。"
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-cyan-500/35 bg-slate-900 shadow-2xl">
        {/* ヘッダー */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/15 text-cyan-300">
              <Wand2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                AI シナリオジェネレーター
              </h2>
              <p className="text-xs text-slate-400">
                テーマを入力すると世界観・勢力・導入シーンを1回のAPI呼出で自動構築し、新スロットを作成します
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isGenerating}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 disabled:opacity-40"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* フォーム */}
        <form
          onSubmit={handleSubmit}
          className="worldos-scroll flex-1 space-y-4 overflow-y-auto p-5"
        >
          {!apiKeyConfigured && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/40 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>
                Gemini API キーが未設定のため生成を実行できません。`.env.local` に `GEMINI_API_KEY` を設定してください。
              </span>
            </div>
          )}

          {/* プリセット */}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-slate-300">
              クイックプリセット（クリックで下書き反映）
            </p>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_THEMES.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isGenerating}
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
              シナリオのテーマ・舞台設定 <span className="text-rose-400">*</span>
            </label>
            <textarea
              required
              rows={4}
              disabled={isGenerating}
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              placeholder="例：中世ダークファンタジー。帝国が崩壊し魔導技術が暴走した辺境の港町で、対立するギルドと教会勢力の狭間で生き延びる物語。"
              className="worldos-scroll w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {/* 主人公イメージ */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">
                主人公のイメージ・名前（任意）
              </label>
              <input
                type="text"
                disabled={isGenerating}
                value={protagonistHint}
                onChange={(e) => setProtagonistHint(e.target.value)}
                placeholder="空欄ならAIが自動設定"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
              />
            </div>

            {/* スロット名 */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">
                セーブスロット名（任意）
              </label>
              <input
                type="text"
                disabled={isGenerating}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="空欄なら世界タイトルを自動設定"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none disabled:opacity-50"
              />
            </div>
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
                  disabled={isGenerating}
                  onClick={() => setTone(opt)}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition ${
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
              disabled={isGenerating}
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={isGenerating || !theme.trim() || !apiKeyConfigured}
              className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>世界を構築中...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>新シナリオを生成して開始</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
