"use client";

import { useState } from "react";
import { Cpu, Globe, KeyRound, Layers, Lock, Sparkles, Wand2 } from "lucide-react";
import { CenterStoryPanel } from "@/components/CenterStoryPanel";
import { LeftStatusPanel } from "@/components/LeftStatusPanel";
import { LoreModal } from "@/components/LoreModal";
import { RightWorldPanel } from "@/components/RightWorldPanel";
import { ScenarioGeneratorModal } from "@/components/ScenarioGeneratorModal";
import {
  createClientSlot,
  createSlotExportPayload,
  deleteClientSlot,
  importClientJson,
  renameClientSlot,
  saveClientLore,
  saveClientTurn,
  switchClientSlot,
} from "@/lib/clientStorage";
import { createDefaultSaveData, DEFAULT_WORLD_LORE } from "@/lib/defaults";
import {
  PlayerStartConfig,
  RECOMMENDED_MODELS,
  SaveData,
  SlotsRegistry,
  WorldLore,
} from "@/types/game";

interface WorldDashboardProps {
  initialWorldLore: WorldLore;
  initialSaveData: SaveData;
  initialSlotsRegistry: SlotsRegistry;
  apiKeyConfigured: boolean;
  activeModel: string;
  passwordRequired: boolean;
  onLock: () => void;
}

export function WorldDashboard({
  initialWorldLore,
  initialSaveData,
  initialSlotsRegistry,
  apiKeyConfigured,
  activeModel,
  passwordRequired,
  onLock,
}: WorldDashboardProps) {
  const [worldLore, setWorldLore] = useState<WorldLore>(initialWorldLore);
  const [saveData, setSaveData] = useState<SaveData>(initialSaveData);
  const [slotsRegistry, setSlotsRegistry] =
    useState<SlotsRegistry>(initialSlotsRegistry);
  const [selectedModel, setSelectedModel] = useState<string>(activeModel);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [lastFailedAction, setLastFailedAction] = useState<string | null>(null);
  const [isLoreOpen, setIsLoreOpen] = useState(false);
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);

  const activeSlotId = slotsRegistry.activeSlotId;

  const modelOptions = RECOMMENDED_MODELS.some((m) => m.id === activeModel)
    ? RECOMMENDED_MODELS
    : [{ id: activeModel, label: `${activeModel}（環境変数）` }, ...RECOMMENDED_MODELS];

  const runTurnAction = async (action: string, modelOverride?: string) => {
    const modelToUse = modelOverride ?? selectedModel;
    setError(null);
    setNotice(null);
    setIsProcessing(true);
    try {
      const res = await fetch("/api/turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          worldLore,
          saveData,
          model: modelToUse,
        }),
      });
      if (res.status === 401) {
        onLock();
        return;
      }
      const data = (await res.json()) as {
        saveData?: SaveData;
        fallbackNotice?: string;
        error?: string;
      };
      if (!res.ok || !data.saveData) {
        throw new Error(data.error || "ターン進行に失敗しました。");
      }
      const nextRegistry = saveClientTurn(activeSlotId, data.saveData);
      setSaveData(data.saveData);
      setSlotsRegistry(nextRegistry);
      if (data.fallbackNotice) setNotice(data.fallbackNotice);
      setLastFailedAction(null);
    } catch (err) {
      setLastFailedAction(action);
      setError(
        err instanceof Error ? err.message : "通信エラーが発生しました。"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSubmitAction = async (action: string) => {
    await runTurnAction(action);
  };

  const handleRetryLastAction = async () => {
    if (!lastFailedAction) return;
    await runTurnAction(lastFailedAction);
  };

  const handleSwitchToLiteAndRetry = async () => {
    if (!lastFailedAction) return;
    const liteModel = "gemini-3.5-flash-lite";
    setSelectedModel(liteModel);
    await runTurnAction(lastFailedAction, liteModel);
  };

  const handleSwitchSlot = (slotId: string) => {
    if (slotId === activeSlotId || isProcessing) return;
    setError(null);
    try {
      const next = switchClientSlot(slotId);
      setWorldLore(next.worldLore);
      setSaveData(next.saveData);
      setSlotsRegistry(next.registry);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "スロット切り替えに失敗しました。"
      );
    }
  };

  const handleGenerateScenario = async (params: {
    theme: string;
    tone: string;
    title: string;
    playerConfig: PlayerStartConfig;
  }) => {
    setError(null);
    const res = await fetch("/api/scenario", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "generate",
        theme: params.theme,
        tone: params.tone,
        model: selectedModel,
        playerConfig: params.playerConfig,
      }),
    });
    if (res.status === 401) {
      onLock();
      return;
    }
    const data = (await res.json()) as {
      worldLore?: WorldLore;
      saveData?: SaveData;
      fallbackNotice?: string;
      error?: string;
    };
    if (!res.ok || !data.worldLore || !data.saveData) {
      throw new Error(data.error || "AIシナリオ生成に失敗しました。");
    }
    const created = createClientSlot({
      title: params.title.trim() || data.worldLore.world_name,
      worldLore: data.worldLore,
      saveData: data.saveData,
      activate: true,
    });
    setWorldLore(created.worldLore);
    setSaveData(created.saveData);
    setSlotsRegistry(created.registry);
    if (data.fallbackNotice) setNotice(data.fallbackNotice);
  };

  const handleCustomStart = async (params: {
    title: string;
    useAI: boolean;
    manualNarrative: string;
    playerConfig: PlayerStartConfig;
  }) => {
    setError(null);
    const res = await fetch("/api/scenario", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "custom_start",
        worldLore,
        referenceFactions: saveData.factions,
        useAI: params.useAI,
        model: selectedModel,
        manualNarrative: params.manualNarrative,
        playerConfig: params.playerConfig,
      }),
    });
    if (res.status === 401) {
      onLock();
      return;
    }
    const data = (await res.json()) as {
      worldLore?: WorldLore;
      saveData?: SaveData;
      fallbackNotice?: string;
      error?: string;
    };
    if (!res.ok || !data.worldLore || !data.saveData) {
      throw new Error(data.error || "カスタム開始に失敗しました。");
    }
    const defaultTitle = params.playerConfig.name?.trim()
      ? `${data.worldLore.world_name}（${params.playerConfig.name.trim()}）`
      : `${data.worldLore.world_name}（新規）`;

    const created = createClientSlot({
      title: params.title.trim() || defaultTitle,
      worldLore: data.worldLore,
      saveData: data.saveData,
      activate: true,
    });
    setWorldLore(created.worldLore);
    setSaveData(created.saveData);
    setSlotsRegistry(created.registry);
    if (data.fallbackNotice) setNotice(data.fallbackNotice);
  };

  const handleCreateDefaultSlot = () => {
    if (isProcessing) return;
    setError(null);
    const created = createClientSlot({
      title: `${DEFAULT_WORLD_LORE.world_name}（新規）`,
      worldLore: DEFAULT_WORLD_LORE,
      saveData: createDefaultSaveData(),
      activate: true,
    });
    setWorldLore(created.worldLore);
    setSaveData(created.saveData);
    setSlotsRegistry(created.registry);
  };

  const handleRenameSlot = (slotId: string, newTitle: string) => {
    setError(null);
    try {
      const nextRegistry = renameClientSlot(slotId, newTitle);
      setSlotsRegistry(nextRegistry);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "スロット名変更に失敗しました。"
      );
    }
  };

  const handleDeleteSlot = (slotId: string) => {
    if (
      !window.confirm(
        "選択したセーブスロットとロア設定をブラウザから削除しますか？"
      )
    ) {
      return;
    }
    setError(null);
    try {
      const next = deleteClientSlot(slotId);
      setWorldLore(next.worldLore);
      setSaveData(next.saveData);
      setSlotsRegistry(next.registry);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "スロット削除に失敗しました。"
      );
    }
  };

  const handleExportSave = () => {
    const activeMeta = slotsRegistry.slots.find((s) => s.id === activeSlotId);
    const payload = createSlotExportPayload(
      activeMeta?.title || worldLore.world_name,
      worldLore,
      saveData
    );
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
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
      const result = importClientJson(activeSlotId, parsed);
      if (result.worldLore) setWorldLore(result.worldLore);
      setSaveData(result.saveData);
      setSlotsRegistry(result.registry);
      setNotice(
        result.mode === "bundle"
          ? "バックアップファイルを新しいスロットとして読み込みました。"
          : "セーブデータを現在のスロットへ読み込みました。"
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "セーブデータの読み込みに失敗しました。"
      );
    }
  };

  const handleResetSave = () => {
    if (
      !window.confirm(
        "現在のセーブスロットを初期サンプル状態にリセットしますか？"
      )
    ) {
      return;
    }
    setError(null);
    const initial = createDefaultSaveData();
    const nextRegistry = saveClientTurn(activeSlotId, initial);
    setSaveData(initial);
    setSlotsRegistry(nextRegistry);
  };

  const handleSaveLore = async (nextLore: WorldLore) => {
    setError(null);
    const nextRegistry = saveClientLore(activeSlotId, nextLore);
    setWorldLore(nextLore);
    setSlotsRegistry(nextRegistry);
  };

  const handleResetLore = async () => {
    setError(null);
    const nextRegistry = saveClientLore(activeSlotId, DEFAULT_WORLD_LORE);
    setWorldLore(DEFAULT_WORLD_LORE);
    setSlotsRegistry(nextRegistry);
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    onLock();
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
              BROWSER LOCALSTORAGE ENGINE · VERCEL READY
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
              onChange={(e) => handleSwitchSlot(e.target.value)}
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
            <span>新シナリオ / 主人公作成</span>
          </button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-900 px-3 py-1 font-mono text-[11px] text-slate-300">
            <Cpu className="h-3.5 w-3.5 text-cyan-400" />
            <select
              aria-label="使用AIモデル選択"
              disabled={isProcessing}
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="bg-transparent font-mono text-[11px] text-slate-200 focus:outline-none"
            >
              {modelOptions.map((m) => (
                <option
                  key={m.id}
                  value={m.id}
                  className="bg-slate-900 text-slate-100"
                >
                  {m.label}
                </option>
              ))}
            </select>
          </div>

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

          {passwordRequired && (
            <button
              type="button"
              onClick={() => void handleLogout()}
              title="画面をロックする"
              className="inline-flex items-center gap-1 rounded-full border border-slate-700/80 bg-slate-900 px-2.5 py-1 font-mono text-[11px] text-slate-300 transition hover:border-amber-500/60 hover:text-amber-300"
            >
              <Lock className="h-3 w-3" />
              <span>ロック</span>
            </button>
          )}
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
            notice={notice}
            canRetryLastAction={Boolean(lastFailedAction)}
            onRetryLastAction={handleRetryLastAction}
            onSwitchToLiteAndRetry={handleSwitchToLiteAndRetry}
            onDismissNotice={() => setNotice(null)}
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

      {/* 新規シナリオ / 主人公設定モーダル */}
      {isGeneratorOpen && (
        <ScenarioGeneratorModal
          apiKeyConfigured={apiKeyConfigured}
          currentWorldName={worldLore.world_name}
          onClose={() => setIsGeneratorOpen(false)}
          onGenerate={handleGenerateScenario}
          onCustomStart={handleCustomStart}
        />
      )}
    </div>
  );
}
