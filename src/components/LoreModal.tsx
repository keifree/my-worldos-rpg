"use client";

import { useState } from "react";
import { BookOpen, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import { LoreEntry, WorldLore } from "@/types/game";

interface LoreModalProps {
  slotId: string;
  worldLore: WorldLore;
  onClose: () => void;
  onSave: (lore: WorldLore) => Promise<void>;
  onResetLore: () => Promise<void>;
}

export function LoreModal({
  slotId,
  worldLore,
  onClose,
  onSave,
  onResetLore,
}: LoreModalProps) {
  const [draft, setDraft] = useState<WorldLore>(worldLore);
  const [isSaving, setIsSaving] = useState(false);

  const updateEntry = (
    index: number,
    field: keyof LoreEntry,
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      lore_entries: prev.lore_entries.map((entry, idx) =>
        idx === index ? { ...entry, [field]: value } : entry
      ),
    }));
  };

  const addEntry = () => {
    setDraft((prev) => ({
      ...prev,
      lore_entries: [
        ...prev.lore_entries,
        { keyword: "", category: "設定", description: "" },
      ],
    }));
  };

  const removeEntry = (index: number) => {
    setDraft((prev) => ({
      ...prev,
      lore_entries: prev.lore_entries.filter((_, idx) => idx !== index),
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const cleaned: WorldLore = {
        world_name: draft.world_name.trim() || "無題の世界",
        gm_rules: draft.gm_rules.trim(),
        lore_entries: draft.lore_entries.filter(
          (e) => e.keyword.trim() || e.description.trim()
        ),
      };
      await onSave(cleaned);
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    if (!window.confirm("world_lore.json を初期サンプル設定に戻しますか？")) {
      return;
    }
    setIsSaving(true);
    try {
      await onResetLore();
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900 shadow-2xl">
        {/* ヘッダー */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-cyan-400" />
            <div>
              <h2 className="text-sm font-bold text-slate-100">
                ロアブック設定（./data/slots/{slotId}/lore.json）
              </h2>
              <p className="text-xs text-slate-400">
                世界観・GMルール・設定用語を編集して次のターンから反映できます
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* コンテンツ */}
        <div className="worldos-scroll flex-1 space-y-5 overflow-y-auto p-5">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              世界名（world_name）
            </label>
            <input
              type="text"
              value={draft.world_name}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, world_name: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-300">
              GM進行ルール・文体・判定基準（gm_rules）
            </label>
            <textarea
              rows={5}
              value={draft.gm_rules}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, gm_rules: e.target.value }))
              }
              className="worldos-scroll w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs leading-relaxed text-slate-100 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300">
                ロアエントリ（lore_entries）
              </label>
              <button
                type="button"
                onClick={addEntry}
                className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-950/40 px-2.5 py-1 text-xs font-medium text-cyan-200 hover:bg-cyan-900/50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>項目を追加</span>
              </button>
            </div>

            <div className="space-y-3">
              {draft.lore_entries.map((entry, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-3.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="キーワード"
                      value={entry.keyword}
                      onChange={(e) =>
                        updateEntry(idx, "keyword", e.target.value)
                      }
                      className="flex-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-100 focus:border-cyan-500 focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="カテゴリ"
                      value={entry.category ?? ""}
                      onChange={(e) =>
                        updateEntry(idx, "category", e.target.value)
                      }
                      className="w-28 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-300 focus:border-cyan-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeEntry(idx)}
                      title="削除"
                      className="rounded-md p-1.5 text-slate-500 hover:bg-rose-950/50 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    placeholder="設定の説明..."
                    value={entry.description}
                    onChange={(e) =>
                      updateEntry(idx, "description", e.target.value)
                    }
                    className="w-full rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs leading-relaxed text-slate-200 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* フッター */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/60 px-5 py-3.5">
          <button
            type="button"
            disabled={isSaving}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>初期サンプルに戻す</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-700 px-4 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
            >
              キャンセル
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-4 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSaving ? "保存中..." : "JSONに保存"}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
