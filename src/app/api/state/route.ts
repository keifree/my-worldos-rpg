import { NextRequest, NextResponse } from "next/server";
import { getActiveModel, isApiKeyConfigured } from "@/lib/gemini";
import { readSlotBundle } from "@/lib/storage";

export async function GET(request: NextRequest) {
  const slotId = request.nextUrl.searchParams.get("slotId") || undefined;
  try {
    const bundle = await readSlotBundle(slotId);

    return NextResponse.json({
      worldLore: bundle.worldLore,
      saveData: bundle.saveData,
      slotsRegistry: bundle.registry,
      apiKeyConfigured: isApiKeyConfigured(),
      activeModel: getActiveModel(),
    });
  } catch (error) {
    console.error("Failed to load initial state:", error);
    return NextResponse.json(
      { error: "ローカルデータの読み込みに失敗しました。" },
      { status: 500 }
    );
  }
}
