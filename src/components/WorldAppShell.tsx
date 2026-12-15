"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthGate } from "@/components/AuthGate";
import { WorldDashboard } from "@/components/WorldDashboard";
import { initializeAndLoadClientState } from "@/lib/clientStorage";
import { SaveData, SlotsRegistry, WorldLore } from "@/types/game";

interface WorldAppShellProps {
  apiKeyConfigured: boolean;
  activeModel: string;
  passwordRequired: boolean;
  initialAuthenticated: boolean;
}

export function WorldAppShell({
  apiKeyConfigured,
  activeModel,
  passwordRequired,
  initialAuthenticated,
}: WorldAppShellProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [loaded, setLoaded] = useState<{
    worldLore: WorldLore;
    saveData: SaveData;
    registry: SlotsRegistry;
  } | null>(null);

  useEffect(() => {
    if (!authenticated) return;
    let cancelled = false;
    void (async () => {
      const state = await initializeAndLoadClientState();
      if (!cancelled) {
        setLoaded(state);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authenticated]);

  if (!authenticated) {
    return (
      <AuthGate
        onAuthenticated={() => {
          setLoaded(null);
          setAuthenticated(true);
        }}
      />
    );
  }

  if (!loaded) {
    return (
      <div className="worldos-grid-bg flex min-h-screen items-center justify-center">
        <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/80 px-5 py-3 font-mono text-xs text-cyan-300">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>WorldOS // ブラウザストレージを読み込んでいます...</span>
        </div>
      </div>
    );
  }

  return (
    <WorldDashboard
      initialWorldLore={loaded.worldLore}
      initialSaveData={loaded.saveData}
      initialSlotsRegistry={loaded.registry}
      apiKeyConfigured={apiKeyConfigured}
      activeModel={activeModel}
      passwordRequired={passwordRequired}
      onLock={() => {
        setLoaded(null);
        setAuthenticated(false);
      }}
    />
  );
}
