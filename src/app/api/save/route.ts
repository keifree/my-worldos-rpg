import { NextRequest, NextResponse } from "next/server";
import {
  resetSaveData,
  validateSaveData,
  writeSaveData,
} from "@/lib/storage";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      mode?: "reset" | "import";
      slotId?: string;
      saveData?: unknown;
    };

    if (body.mode === "reset") {
      const result = await resetSaveData(body.slotId);
      return NextResponse.json({
        saveData: result.saveData,
        slotsRegistry: result.registry,
      });
    }

    if (body.mode === "import") {
      if (!validateSaveData(body.saveData)) {
        return NextResponse.json(
          { error: "無効なセーブデータJSON形式です。" },
          { status: 400 }
        );
      }
      const result = await writeSaveData(body.saveData, body.slotId);
      return NextResponse.json({
        saveData: result.saveData,
        slotsRegistry: result.registry,
      });
    }

    return NextResponse.json(
      { error: "不正な操作モードです。" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Save management error:", error);
    return NextResponse.json(
      { error: "セーブデータの操作に失敗しました。" },
      { status: 500 }
    );
  }
}
