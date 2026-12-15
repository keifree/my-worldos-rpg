import { Suspense } from "react";
import { connection } from "next/server";
import { WorldAppShell } from "@/components/WorldAppShell";
import { isPasswordRequired, isRequestAuthenticated } from "@/lib/auth";
import { getActiveModel, isApiKeyConfigured } from "@/lib/gemini";

async function AppLoader() {
  await connection();
  const initialAuthenticated = await isRequestAuthenticated();

  return (
    <WorldAppShell
      apiKeyConfigured={isApiKeyConfigured()}
      activeModel={getActiveModel()}
      passwordRequired={isPasswordRequired()}
      initialAuthenticated={initialAuthenticated}
    />
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#060911] font-mono text-xs text-cyan-400">
          WorldOS // システムを起動しています...
        </div>
      }
    >
      <AppLoader />
    </Suspense>
  );
}
