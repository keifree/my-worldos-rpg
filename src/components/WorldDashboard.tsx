"use client";

import { useState } from "react";
import { Cpu, Globe, KeyRound, Layers, Sparkles, Wand2 } from "lucide-react";
import { CenterStoryPanel } from "@/components/CenterStoryPanel";
import { LeftStatusPanel } from "@/components/LeftStatusPanel";
import { LoreModal } from "@/components/LoreModal";
import { RightWorldPanel } from "@/components/RightWorldPanel";
import { ScenarioGeneratorModal } from "@/components/ScenarioGeneratorModal";
import { SaveData, SlotsRegistry, WorldLore } from "@/types/game";

interface WorldDashboardProps {
  initialWorldLore: WorldLore;
  initialSaveData: SaveData;
  initialSlotsRegistry: SlotsRegistry;
  apiKeyConfigured: boolean;
  activeModel: string;
}

export function WorldDashboard({
  initialWorldLore,
  initialSaveData,
  initialSlotsRegistry,
  apiKeyConfigured,
  activeModel,
}: WorldDashboardProps) {
  const [worldLore, setWorldLore] = useState<WorldLore>(initialWorldLore);
  const [saveData, setSaveData] = useState<SaveData>(initialSaveData);
  const [slotsRegistry, setSlotsRegistry] =
    useState<SlotsRegistry>(initialSlotsRegistry);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoreOpen, setIsLoreOpen] = useState(false);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);

  const activeSlotId = slotsRegistry.activeSlotId;

  const handleSubmitAction = async (action: string) => {
    setError(null);
    setIsProcessing(true);
    try {
      const res = await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, slotId: activeSlotId }),
      });
      const data = (await res.json()) as {
        saveData?: SaveData;
        slotsRegistry?: SlotsRegistry;
        error?: string;
      };
      if (!res.ok || !data.saveData) {
        throw new Error(data.error || "ターン進行に失敗しました。");
      }
      setSaveData(data.saveData);
      if (data.slotsRegistry) setSlotsRegistry(data.slotsRegistry);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "通信エラーが発生しました。"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSwitchSlot = async (slotId: string) => {
    if (slotId === activeSlotId || isProcessing) return;
    setError(null);
    setIsProcessing(true);
    try {
      const res = await fetch("/api/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "switch", slotId }),
      });
      const data = (await res.json()) as {
        worldLore?: WorldLore;
        saveData?: SaveData;
        slotsRegistry?: SlotsRegistry;
        error?: string;
      };
      if (!res.ok || !data.worldLore || !data.saveData || !data.slotsRegistry) {
        throw new Error(data.error || "スロット切り替えに失敗しました。");
      }
      setWorldLore(data.worldLore);
      setSaveData(data.saveData);
      setSlotsRegistry(data.slotsRegistry);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "スロット切り替えに失敗しました。"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateScenario = async (params: {
    theme: string;
    protagonistHint: string;
    tone: string;
    title: string;
  }) => {
    setError(null);
    const res = await fetch("/api/slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "generate",
        theme: params.theme,
        protagonistHint: params.protagonistHint,
        tone: params.tone,
        title: params.title,
      }),
    });
    const data = (await res.json()) as {
      worldLore?: WorldLore;
      saveData?: SaveData;
      slotsRegistry?: SlotsRegistry;
      error?: string;
    };
    if (!res.ok || !data.worldLore || !data.saveData || !data.slotsRegistry) {
      throw new Error(data.error || "AIシナリオ生成に失敗しました。");
    }
    setWorldLore(data.worldLore);
    setSaveData(data.saveData);
    setSlotsRegistry(data.slotsRegistry);
  };

  const handleCreateDefaultSlot = async () => {
    if (isProcessing) return;
    setError(null);
    setIsProcessing(true);
    try {
      const res = await fetch("/api/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "create_default" }),
      });
      const data = (await res.json()) as {
        worldLore?: WorldLore;
        saveData?: SaveData;
        slotsRegistry?: SlotsRegistry;
        error?: string;
      };
      if (!res.ok || !data.worldLore || !data.saveData || !data.slotsRegistry) {
        throw new Error(data.error || "新規スロット作成に失敗しました。");
      }
      setWorldLore(data.worldLore);
      setSaveData(data.saveData);
      setSlotsRegistry(data.slotsRegistry);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "新規スロット作成に失敗しました。"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRenameSlot = async (slotId: string, newTitle: string) => {
    setError(null);
    try {
      const res = await fetch("/api/slots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "rename", slotId, title: newTitle }),
      });
      const data = (await res.json()) as {
        slotsRegistry?: SlotsRegistry;
        error?: string;
      };
      if (!res.ok || !data.slotsRegistry) {
        throw new Error(data.error || "スロット名変更に失敗しました。");
      }
      setSlotsRegistry(data.slotsRegistry);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "スロット名変更に失敗しました。"
      );
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    if (
      !window.confirm(
        "選択したセーブスロットとロア設定を完全に削除しますか？"
      )
    ) {
      return;
    }
    setError(null);
    setIsProcessing(true);
    try {
      const res = await fetch(
        `/api/slots?slotId=${encodeURIComponent(slotId)}`,
        { method: "DELETE" }
      );
      const data = (await res.json()) as {
        worldLore?: WorldLore;
        saveData?: SaveData;
        slotsRegistry?: SlotsRegistry;
        error?: string;
      };
      if (!res.ok || !data.worldLore || !data.saveData || !data.slotsRegistry) {
        throw new Error(data.error || "スロット削除に失敗しました。");
      }
      setWorldLore(data.worldLore);
      setSaveData(data.saveData);
      setSlotsRegistry(data.slotsRegistry);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "スロット削除に失敗しました。"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportSave = () => {
    const blob = new Blob([JSON.stringify(saveData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `worldos_${activeSlotId}_turn${saveData.turn}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSave = async (file: File) => {
    setError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const res = await fetch("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "import",
          slotId: activeSlotId,
          saveData: parsed,
        }),
      });
      const data = (await res.json()) as {
        saveData?: SaveData;
        slotsRegistry?: SlotsRegistry;
        error?: string;
      };
      if (!res.ok || !data.saveData) {
        throw new Error(data.error || "インポートに失敗しました。");
      }
      setSaveData(data.saveData);
      if (data.slotsRegistry) setSlotsRegistry(data.slotsRegistry);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "セーブデータの読み込みに失敗しました。"
      );
    }
  };

  const handleResetSave = async () => {
    if (
      !window.confirm(
        "現在のセーブスロットを初期サンプル状態にリセットしますか？"
      )
    ) {
      return;
    }
    setError(null);
    setIsProcessing(true);
    try {
      const res = await fetch("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "reset", slotId: activeSlotId }),
      });
      const data = (await res.json()) as {
        saveData?: SaveData;
        slotsRegistry?: SlotsRegistry;
        error?: string;
      };
      if (!res.ok || !data.saveData) {
        throw new Error(data.error || "リセットに失敗しました。");
      }
      setSaveData(data.saveData);
      if (data.slotsRegistry) setSlotsRegistry(data.slotsRegistry);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "リセットに失敗しました。"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSaveLore = async (nextLore: WorldLore) => {
    setError(null);
    const res = await fetch("/api/lore", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId: activeSlotId, worldLore: nextLore }),
    });
    const data = (await res.json()) as {
      worldLore?: WorldLore;
      slotsRegistry?: SlotsRegistry;
      error?: string;
    };
    if (!res.ok || !data.worldLore) {
      throw new Error(data.error || "ロアブックの保存に失敗しました。");
    }
    setWorldLore(data.worldLore);
    if (data.slotsRegistry) setSlotsRegistry(data.slotsRegistry);
  };

  const handleResetLore = async () => {
    setError(null);
    const res = await fetch("/api/lore", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slotId: activeSlotId, reset: true }),
    });
    const data = (await res.json()) as {
      worldLore?: WorldLore;
      slotsRegistry?: SlotsRegistry;
      error?: string;
    };
    if (!res.ok || !data.worldLore) {
      throw new Error(data.error || "ロアブックの初期化に失敗しました。");
    }
    setWorldLore(data.worldLore);
    if (data.slotsRegistry) setSlotsRegistry(data.slotsRegistry);
  };

  return (
    <div className="worldos-grid-bg flex min-h-screen flex-col lg:h-screen lg:overflow-hidden">
      {/* トップシステムバー */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-950/85 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-500/40 bg-cyan-500/10 text-cyan-400">
            <Globe className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold tracking-widest text-cyan-400 uppercase">
                WorldOS
              </span>
              <span className="text-slate-600">/</span>
              <h1 className="text-sm font-bold text-slate-100">
                {worldLore.world_name}
              </h1>
            </div>
            <p className="font-mono text-[10px] text-slate-400">
              LOCAL JSON SIMULATION ENGINE · MULTI-SLOT READY
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* ヘッダー スロット切替ドロップダウン */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200">
            <Layers className="h-3.5 w-3.5 text-amber-400" />
            <select
              aria-label="セーブスロット切り替え"
              disabled={isProcessing}
              value={activeSlotId}
              onChange={(e) => void handleSwitchSlot(e.target.value)}
              className="max-w-[190px] truncate bg-transparent text-xs font-medium text-slate-100 focus:outline-none"
            >
              {slotsRegistry.slots.map((slot) => (
                <option
                  key={slot.id}
                  value={slot.id}
                  className="bg-slate-900 text-slate-100"
                >
                  {slot.title} (T{slot.turn})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => setIsGeneratorOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/45 bg-emerald-950/50 px-3 py-1 text-[11px] font-semibold text-emerald-200 transition hover:border-emerald-400 hover:bg-emerald-900/60 disabled:opacity-50"
          >
            <Wand2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>AI新シナリオ</span>
          </button>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900 px-3 py-1 font-mono text-[11px] text-slate-300">
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            <span>MODEL: {activeModel}</span>
          </span>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] ${
              apiKeyConfigured
                ? "border-emerald-500/35 bg-emerald-950/40 text-emerald-300"
                : "border-amber-500/40 bg-amber-950/40 text-amber-300"
            }`}
          >
            {apiKeyConfigured ? (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>GEMINI API READY</span>
              </>
            ) : (
              <>
                <KeyRound className="h-3.5 w-3.5" />
                <span>API KEY NOT SET</span>
              </>
            )}
          </span>
        </div>
      </header>

      {/* 3カラム・ダッシュボード (25% / 50% / 25%) */}
      <div className="grid flex-1 grid-cols-1 gap-3 p-3 lg:min-h-0 lg:grid-cols-12">
        <div className="lg:col-span-3 lg:min-h-0">
          <LeftStatusPanel saveData={saveData} />
        </div>

        <div className="lg:col-span-6 lg:min-h-0">
          <CenterStoryPanel
            saveData={saveData}
            apiKeyConfigured={apiKeyConfigured}
            isProcessing={isProcessing}
            error={error}
            onSubmitAction={handleSubmitAction}
          />
        </div>

        <div className="lg:col-span-3 lg:min-h-0">
          <RightWorldPanel
            saveData={saveData}
            slotsRegistry={slotsRegistry}
            isProcessing={isProcessing}
            onOpenLore={() => setIsLoreOpen(true)}
            onOpenGenerator={() => setIsGeneratorOpen(true)}
            onSwitchSlot={handleSwitchSlot}
            onCreateDefaultSlot={handleCreateDefaultSlot}
            onRenameSlot={handleRenameSlot}
            onDeleteSlot={handleDeleteSlot}
            onExportSave={handleExportSave}
            onImportSave={handleImportSave}
            onResetSave={handleResetSave}
          />
        </div>
      </div>

      {/* ロアブック閲覧・編集モーダル */}
      {isLoreOpen && (
        <LoreModal
          slotId={activeSlotId}
          worldLore={worldLore}
          onClose={() => setIsLoreOpen(false)}
          onSave={handleSaveLore}
          onResetLore={handleResetLore}
        />
      )}

      {/* AI シナリオジェネレーターモーダル */}
      {isGeneratorOpen && (
        <ScenarioGeneratorModal
          apiKeyConfigured={apiKeyConfigured}
          onClose={() => setIsGeneratorOpen(false)}
          onGenerate={handleGenerateScenario}
        />
      )}
    </div>
  );
}
