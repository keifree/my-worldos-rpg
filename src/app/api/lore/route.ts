import { NextRequest, NextResponse } from "next/server";
import { DEFAULT_WORLD_LORE } from "@/lib/defaults";
import { validateWorldLore, writeWorldLore } from "@/lib/storage";

export async function PUT(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      slotId?: string;
      worldLore?: unknown;
      reset?: boolean;
    };

    if (body.reset) {
      const result = await writeWorldLore(DEFAULT_WORLD_LORE, body.slotId);
      return NextResponse.json({
        worldLore: result.worldLore,
        slotsRegistry: result.registry,
      });
    }

    if (!validateWorldLore(body.worldLore)) {
      return NextResponse.json(
        { error: "無効なロアブック形式です。世界名とエントリを確認してください。" },
        { status: 400 }
      );
    }

    const result = await writeWorldLore(body.worldLore, body.slotId);
    return NextResponse.json({
      worldLore: result.worldLore,
      slotsRegistry: result.registry,
    });
  } catch (error) {
    console.error("World lore update error:", error);
    return NextResponse.json(
      { error: "ロアブックの保存に失敗しました。" },
      { status: 500 }
    );
  }
}
