import { NextRequest, NextResponse } from "next/server";
import { createDefaultSaveData, DEFAULT_WORLD_LORE } from "@/lib/defaults";
import { generateScenarioBundle } from "@/lib/gemini";
import {
  createNewSlot,
  deleteSlot,
  listSlots,
  readSlotBundle,
  renameSlot,
  setActiveSlot,
} from "@/lib/storage";

export async function GET() {
  try {
    const registry = await listSlots();
    return NextResponse.json({ slotsRegistry: registry });
  } catch (error) {
    console.error("Failed to list slots:", error);
    return NextResponse.json(
      { error: "スロット一覧の取得に失敗しました。" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      mode?: "switch" | "generate" | "create_default" | "rename";
      slotId?: string;
      title?: string;
      theme?: string;
      protagonistHint?: string;
      tone?: string;
    };

    if (body.mode === "switch") {
      if (!body.slotId) {
        return NextResponse.json(
          { error: "切り替え先のスロットIDを指定してください。" },
          { status: 400 }
        );
      }
      await setActiveSlot(body.slotId);
      const bundle = await readSlotBundle(body.slotId);
      return NextResponse.json({
        worldLore: bundle.worldLore,
        saveData: bundle.saveData,
        slotsRegistry: bundle.registry,
      });
    }

    if (body.mode === "generate") {
      const theme = body.theme?.trim();
      if (!theme) {
        return NextResponse.json(
          { error: "シナリオのテーマ・舞台設定を入力してください。" },
          { status: 400 }
        );
      }
      const { worldLore, saveData } = await generateScenarioBundle({
        theme,
        protagonistHint: body.protagonistHint,
        tone: body.tone,
      });
      const created = await createNewSlot({
        title: body.title?.trim() || worldLore.world_name,
        worldLore,
        saveData,
        activate: true,
      });
      return NextResponse.json({
        worldLore: created.worldLore,
        saveData: created.saveData,
        slotsRegistry: created.registry,
      });
    }

    if (body.mode === "create_default") {
      const created = await createNewSlot({
        title: body.title?.trim() || `${DEFAULT_WORLD_LORE.world_name}（新規）`,
        worldLore: DEFAULT_WORLD_LORE,
        saveData: createDefaultSaveData(),
        activate: true,
      });
      return NextResponse.json({
        worldLore: created.worldLore,
        saveData: created.saveData,
        slotsRegistry: created.registry,
      });
    }

    if (body.mode === "rename") {
      if (!body.slotId || !body.title?.trim()) {
        return NextResponse.json(
          { error: "スロットIDと新しい名前を指定してください。" },
          { status: 400 }
        );
      }
      const registry = await renameSlot(body.slotId, body.title);
      return NextResponse.json({ slotsRegistry: registry });
    }

    return NextResponse.json(
      { error: "不正な操作モードです。" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Slot operation error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "スロット操作中にエラーが発生しました。";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const slotId = request.nextUrl.searchParams.get("slotId");
    if (!slotId) {
      return NextResponse.json(
        { error: "削除するスロットIDを指定してください。" },
        { status: 400 }
      );
    }
    await deleteSlot(slotId);
    const bundle = await readSlotBundle();
    return NextResponse.json({
      worldLore: bundle.worldLore,
      saveData: bundle.saveData,
      slotsRegistry: bundle.registry,
    });
  } catch (error) {
    console.error("Slot delete error:", error);
    const message =
      error instanceof Error ? error.message : "スロット削除に失敗しました。";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
