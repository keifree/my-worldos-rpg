"use client";

import { useRef, useState } from "react";
import {
  BookOpen,
  Download,
  FolderPlus,
  History,
  Layers,
  Newspaper,
  Pencil,
  Radio,
  RotateCcw,
  Trash2,
  Upload,
  Wand2,
} from "lucide-react";
import { NewsCategory, SaveData, SlotsRegistry } from "@/types/game";

interface RightWorldPanelProps {
  saveData: SaveData;
  slotsRegistry: SlotsRegistry;
  isProcessing: boolean;
  onOpenLore: () => void;
  onOpenGenerator: () => void;
  onSwitchSlot: (slotId: string) => void;
  onCreateDefaultSlot: () => void;
  onRenameSlot: (slotId: string, newTitle: string) => void;
  onDeleteSlot: (slotId: string) => void;
  onExportSave: () => void;
  onImportSave: (file: File) => void;
  onResetSave: () => void;
}

function getCategoryStyle(category: NewsCategory): {
  badge: string;
  label: string;
} {
  switch (category) {
    case "NEWS":
      return {
        badge: "border-cyan-500/40 bg-cyan-500/15 text-cyan-300",
        label: "NEWS",
      };
    case "SNS":
      return {
        badge: "border-emerald-500/40 bg-emerald-500/15 text-emerald-300",
        label: "SNS",
      };
    case "RUMOR":
      return {
        badge: "border-amber-500/40 bg-amber-500/15 text-amber-300",
        label: "RUMOR",
      };
    default:
      return {
        badge: "border-slate-600 bg-slate-800 text-slate-300",
        label: category,
      };
  }
}

export function RightWorldPanel({
  saveData,
  slotsRegistry,
  isProcessing,
  onOpenLore,
  onOpenGenerator,
  onSwitchSlot,
  onCreateDefaultSlot,
  onRenameSlot,
  onDeleteSlot,
  onExportSave,
  onImportSave,
  onResetSave,
}: RightWorldPanelProps) {
  const [activeTab, setActiveTab] = useState<"news" | "memory" | "slots">(
    "news"
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportSave(file);
    }
    e.target.value = "";
  };

  const handleRename = (slotId: string, currentTitle: string) => {
    const next = window.prompt("新しいスロット名を入力してください：", currentTitle);
    if (next && next.trim() && next.trim() !== currentTitle) {
      onRenameSlot(slotId, next.trim());
    }
  };

  return (
    <aside className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-800/80 bg-slate-900/75 backdrop-blur-md">
      {/* ヘッダー & タブ切替 */}
      <div className="space-y-2.5 border-b border-slate-800/80 px-4 py-3">
        <div className="flex items-center gap-2">
          <Radio className="h-4 w-4 shrink-0 text-cyan-400" />
          <h2 className="text-xs font-semibold tracking-wider text-slate-200 uppercase">
            World Feed & Slots
          </h2>
        </div>
        <div className="grid grid-cols-3 rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-[11px]">
          <button
            type="button"
            onClick={() => setActiveTab("news")}
            className={`inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 transition ${
              activeTab === "news"
                ? "bg-slate-800 font-semibold text-cyan-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Newspaper className="h-3 w-3" />
            <span>速報</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("memory")}
            className={`inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 transition ${
              activeTab === "memory"
                ? "bg-slate-800 font-semibold text-emerald-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <History className="h-3 w-3" />
            <span>記憶</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("slots")}
            className={`inline-flex items-center justify-center gap-1 rounded-md px-2 py-1.5 transition ${
              activeTab === "slots"
                ? "bg-slate-800 font-semibold text-amber-300"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Layers className="h-3 w-3" />
            <span>スロット({slotsRegistry.slots.length})</span>
          </button>
        </div>
      </div>

      {/* タイムライン / 記憶 / スロット一覧エリア */}
      <div className="worldos-scroll flex-1 space-y-2.5 overflow-y-auto p-4">
        {activeTab === "news" &&
          (saveData.news_feed.length > 0 ? (
            saveData.news_feed.map((item) => {
              const style = getCategoryStyle(item.category);
              return (
                <div
                  key={item.id}
                  className="space-y-1.5 rounded-lg border border-slate-800/90 bg-slate-950/60 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-bold ${style.badge}`}
                    >
                      {style.label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">
                      T{item.turn} · {item.date_time}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-300">
                    {item.source}
                  </p>
                  <p className="text-xs leading-relaxed text-slate-300/90">
                    {item.content}
                  </p>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-slate-500">まだニュースはありません。</p>
          ))}

        {activeTab === "memory" && (
          <div className="space-y-2">
            <p className="font-mono text-[10px] text-slate-400">
              長期記憶要約ログ（直近15件がAIプロンプトへ送信されます）
            </p>
            {[...saveData.memory_summaries].reverse().map((mem, idx) => (
              <div
                key={`${mem.turn}-${idx}`}
                className="space-y-1 rounded-lg border border-slate-800/90 bg-slate-950/60 p-3"
              >
                <span className="font-mono text-[10px] font-semibold text-emerald-400">
                  TURN {mem.turn}
                </span>
                <p className="text-xs leading-relaxed text-slate-300">
                  {mem.summary}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeTab === "slots" && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] text-slate-400">
                並行進行中のセーブスロット
              </p>
              <button
                type="button"
                disabled={isProcessing}
                onClick={onCreateDefaultSlot}
                className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200 disabled:opacity-50"
              >
                <FolderPlus className="h-3 w-3 text-cyan-400" />
                <span>標準新規</span>
              </button>
            </div>

            <div className="space-y-2">
              {slotsRegistry.slots.map((slot) => {
                const isActive = slot.id === slotsRegistry.activeSlotId;
                return (
                  <div
                    key={slot.id}
                    className={`rounded-lg border p-3 transition ${
                      isActive
                        ? "border-cyan-500/60 bg-cyan-950/25"
                        : "border-slate-800/90 bg-slate-950/60 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        disabled={isProcessing || isActive}
                        onClick={() => onSwitchSlot(slot.id)}
                        className="flex-1 text-left"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              isActive ? "bg-cyan-400" : "bg-slate-600"
                            }`}
                          />
                          <span className="text-xs font-bold text-slate-100 line-clamp-1">
                            {slot.title}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[10px] text-slate-400">
                          TURN {slot.turn} · {slot.date_time}
                        </p>
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isProcessing}
                          title="スロット名を変更"
                          onClick={() => handleRename(slot.id, slot.title)}
                          className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        {slotsRegistry.slots.length > 1 && (
                          <button
                            type="button"
                            disabled={isProcessing}
                            title="このスロットを削除"
                            onClick={() => onDeleteSlot(slot.id)}
                            className="rounded p-1 text-slate-500 hover:bg-rose-950/50 hover:text-rose-400 disabled:opacity-50"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    {!isActive && (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => onSwitchSlot(slot.id)}
                        className="mt-2 w-full rounded border border-slate-700/80 bg-slate-900 py-1 text-[11px] font-medium text-cyan-300 transition hover:border-cyan-500/50 hover:bg-cyan-950/40 disabled:opacity-50"
                      >
                        このスロットへ切替
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* システム管理パネル */}
      <div className="space-y-2 border-t border-slate-800/80 bg-slate-950/75 p-4">
        <p className="font-mono text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
          Scenario & Save (Browser Storage)
        </p>

        {/* 新シナリオ・主人公作成ボタン */}
        <button
          type="button"
          disabled={isProcessing}
          onClick={onOpenGenerator}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/35 px-3 py-2 text-xs font-semibold text-emerald-200 transition hover:border-emerald-400 hover:bg-emerald-900/45 disabled:opacity-50"
        >
          <Wand2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>新シナリオ / 主人公設定（新スロット）</span>
        </button>

        {/* ロアブック編集モーダルボタン */}
        <button
          type="button"
          onClick={onOpenLore}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-950/40 px-3 py-2 text-xs font-semibold text-cyan-200 transition hover:border-cyan-400 hover:bg-cyan-900/50"
        >
          <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
          <span>ロアブック閲覧・編集</span>
        </button>

        {/* エクスポート / インポート / リセット */}
        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onExportSave}
            className="flex items-center justify-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-2 text-[11px] font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-cyan-400" />
            <span>出力</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2 py-2 text-[11px] font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-400" />
            <span>読込</span>
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={onResetSave}
            className="flex items-center justify-center gap-1 rounded-lg border border-rose-500/30 bg-rose-950/30 px-2 py-2 text-[11px] font-medium text-rose-200 transition hover:border-rose-500/60 hover:bg-rose-900/40 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5 text-rose-400" />
            <span>初期化</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>
    </aside>
  );
}
