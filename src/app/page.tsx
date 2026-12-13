import { Suspense } from "react";
import { connection } from "next/server";
import { WorldDashboard } from "@/components/WorldDashboard";
import { getActiveModel, isApiKeyConfigured } from "@/lib/gemini";
import { readSlotBundle } from "@/lib/storage";

async function DashboardLoader() {
  await connection();
  const bundle = await readSlotBundle();

  return (
    <WorldDashboard
      initialWorldLore={bundle.worldLore}
      initialSaveData={bundle.saveData}
      initialSlotsRegistry={bundle.registry}
      apiKeyConfigured={isApiKeyConfigured()}
      activeModel={getActiveModel()}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#060911] font-mono text-xs text-cyan-400">
          WorldOS // ローカルワールドデータを読み込んでいます...
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
