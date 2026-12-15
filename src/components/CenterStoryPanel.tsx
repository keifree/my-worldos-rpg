"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  CornerDownLeft,
  KeyRound,
  Loader2,
  Send,
  Terminal,
} from "lucide-react";
import { SaveData } from "@/types/game";

interface CenterStoryPanelProps {
  saveData: SaveData;
  apiKeyConfigured: boolean;
  isProcessing: boolean;
  error: string | null;
  notice: string | null;
  canRetryLastAction: boolean;
  onRetryLastAction: () => Promise<void>;
  onSwitchToLiteAndRetry: () => Promise<void>;
  onDismissNotice: () => void;
  onSubmitAction: (action: string) => Promise<void>;
}

export function CenterStoryPanel({
  saveData,
  apiKeyConfigured,
  isProcessing,
  error,
  notice,
  canRetryLastAction,
  onRetryLastAction,
  onSwitchToLiteAndRetry,
  onDismissNotice,
  onSubmitAction,
}: CenterStoryPanelProps) {
  const [input, setInput] = useState("");
  const logEndRef = useRef<HTMLDivElement | null>(null);

  const latestLog = saveData.recent_logs[saveData.recent_logs.length - 1];
  const latestChoices = latestLog?.choices ?? [];

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [saveData.recent_logs.length, isProcessing]);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isProcessing) return;
    setInput("");
    await onSubmitAction(trimmed);
  };

  const handleChoiceClick = async (choice: string) => {
    if (isProcessing) return;
    await onSubmitAction(choice);
  };

  return (
    <main className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-slate-900/75 backdrop-blur-md">
      {/* パネルヘッダー */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-emerald-400" />
          <h2 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
            Narrative Stream // Game Master
          </h2>
        </div>
        <span className="font-mono text-[11px] text-slate-400">
          ログ保持: {saveData.recent_logs.length}件（API送信: 直近3ターン）
        </span>
      </div>

      {/* APIキー未設定時の分かりやすい案内バナー */}
      {!apiKeyConfigured && (
        <div className="mx-4 mt-3 rounded-lg border border-amber-500/40 bg-amber-950/40 p-3.5 text-xs text-amber-100">
          <div className="flex items-start gap-2.5">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div className="space-y-1.5">
              <p className="font-semibold text-amber-300">
                Gemini API キーが未設定です
              </p>
              <p className="leading-relaxed text-amber-100/90">
                ターンを進行するには、プロジェクト直下の{" "}
                <code className="rounded bg-slate-950/80 px-1.5 py-0.5 font-mono text-amber-300">
                  .env.local
                </code>{" "}
                にキーを設定してください（設定後、開発サーバーを再起動してください）。
              </p>
              <pre className="overflow-x-auto rounded border border-amber-500/20 bg-slate-950/90 px-3 py-2 font-mono text-[11px] text-cyan-300">
                GEMINI_API_KEY=your_api_key_here
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* 物語ログ表示エリア */}
      <div className="worldos-scroll flex-1 space-y-5 overflow-y-auto p-4 sm:p-5">
        {saveData.recent_logs.map((log, index) => {
          const isLatest = index === saveData.recent_logs.length - 1;
          return (
            <article
              key={`${log.turn}-${index}`}
              className={`space-y-3 rounded-xl border p-4 transition-colors ${
                isLatest
                  ? "border-cyan-500/35 bg-slate-950/75 shadow-[0_0_24px_rgba(6,182,212,0.06)]"
                  : "border-slate-800/70 bg-slate-950/40 opacity-85"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                <span className="font-mono text-xs font-semibold text-cyan-400">
                  TURN {log.turn}
                </span>
                <span className="font-mono text-[11px] text-slate-400">
                  {log.date_time}
                </span>
              </div>

              {/* プレイヤーの行動ログ */}
              <div className="rounded-lg border border-emerald-500/20 bg-emerald-950/20 px-3 py-2 text-xs text-emerald-200">
                <span className="mr-2 font-mono text-[10px] font-bold tracking-wider text-emerald-400 uppercase">
                  ACTION
                </span>
                {log.player_action}
              </div>

              {/* GMの描写 */}
              <div className="whitespace-pre-wrap text-sm leading-7 text-slate-200">
                {log.narrative}
              </div>
            </article>
          );
        })}

        {isProcessing && (
          <div className="flex items-center gap-3 rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4 text-sm text-cyan-200">
            <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
            <span className="font-mono text-xs">
              WorldOS シミュレーション演算中... 世界状態・ニュース・選択肢を生成しています
            </span>
          </div>
        )}

        {notice && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-500/35 bg-cyan-950/30 px-3.5 py-2.5 text-xs text-cyan-200">
            <span>{notice}</span>
            <button
              type="button"
              onClick={onDismissNotice}
              className="shrink-0 rounded px-2 py-0.5 text-[11px] text-cyan-300 hover:bg-cyan-900/50"
            >
              閉じる
            </button>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3.5 text-xs text-rose-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div className="flex-1 space-y-2">
              <p className="font-semibold text-rose-300">エラーが発生しました</p>
              <p className="leading-relaxed">{error}</p>
              {canRetryLastAction && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void onRetryLastAction()}
                    className="rounded-md border border-rose-400/50 bg-rose-900/50 px-2.5 py-1 text-[11px] font-semibold text-rose-100 hover:bg-rose-800/60 disabled:opacity-50"
                  >
                    同じ行動を再試行
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void onSwitchToLiteAndRetry()}
                    className="rounded-md border border-cyan-400/50 bg-cyan-950/60 px-2.5 py-1 text-[11px] font-semibold text-cyan-200 hover:bg-cyan-900/60 disabled:opacity-50"
                  >
                    軽量モデル（gemini-3.5-flash-lite）へ切替えて再試行
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <div ref={logEndRef} />
      </div>

      {/* 選択肢 & 自由行動入力フォーム */}
      <div className="border-t border-slate-800/80 bg-slate-950/70 p-4 space-y-3">
        {/* 3つの選択肢ボタン */}
        {latestChoices.length > 0 && (
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Suggested Actions (クリックで即行動 / 右端アイコンで入力欄へ反映)
            </p>
            <div className="grid gap-1.5">
              {latestChoices.map((choice, idx) => (
                <div key={idx} className="flex items-stretch gap-1.5">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => handleChoiceClick(choice)}
                    className="group flex flex-1 items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-left text-xs text-slate-200 transition hover:border-cyan-500/60 hover:bg-cyan-950/40 hover:text-cyan-100 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-slate-800 font-mono text-[11px] font-bold text-cyan-400 group-hover:bg-cyan-500/20">
                      {idx + 1}
                    </span>
                    <span className="flex-1 leading-snug">{choice}</span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 transition group-hover:translate-x-0.5 group-hover:text-cyan-400" />
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    title="入力欄にコピーして編集する"
                    onClick={() => setInput(choice)}
                    className="flex items-center justify-center rounded-lg border border-slate-700/80 bg-slate-900/90 px-2.5 text-slate-400 transition hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-50"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 自由行動入力フォーム */}
        <form onSubmit={handleSubmit} className="space-y-2">
          <div className="relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
              disabled={isProcessing}
              rows={2}
              placeholder="自由に行動を入力してください（例：店のマスターにチップの紋章について尋ねる）"
              className="worldos-scroll w-full resize-none rounded-lg border border-slate-700/90 bg-slate-900/95 px-3.5 py-2.5 pr-24 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500/70 focus:outline-none focus:ring-1 focus:ring-cyan-500/40 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={isProcessing || !input.trim()}
              className="absolute right-2 bottom-2.5 inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
            >
              {isProcessing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              <span>実行</span>
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="h-3 w-3" />
              Ctrl + Enter でも送信できます
            </span>
            <span className="font-mono">1 Turn = 1 API Request</span>
          </div>
        </form>
      </div>
    </main>
  );
}
