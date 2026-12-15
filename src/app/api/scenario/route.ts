import { NextRequest, NextResponse } from "next/server";
import { isRequestAuthenticated } from "@/lib/auth";
import {
  createManualCustomSaveData,
  generateCustomStartInWorld,
  generateScenarioBundle,
} from "@/lib/gemini";
import { validateWorldLore } from "@/lib/validators";
import { FactionState, PlayerStartConfig } from "@/types/game";

export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    if (!(await isRequestAuthenticated())) {
      return NextResponse.json(
        { error: "認証が必要です。パスワードを入力してください。" },
        { status: 401 }
      );
    }

    const body = (await request.json()) as {
      mode?: "generate" | "custom_start";
      theme?: string;
      tone?: string;
      model?: string;
      useAI?: boolean;
      manualNarrative?: string;
      playerConfig?: PlayerStartConfig;
      worldLore?: unknown;
      referenceFactions?: Record<string, FactionState>;
    };

    if (body.mode === "generate") {
      const theme = body.theme?.trim();
      if (!theme) {
        return NextResponse.json(
          { error: "シナリオのテーマ・舞台設定を入力してください。" },
          { status: 400 }
        );
      }
      const result = await generateScenarioBundle({
        theme,
        tone: body.tone,
        playerConfig: body.playerConfig,
        modelOverride: body.model,
      });
      return NextResponse.json({
        worldLore: result.worldLore,
        saveData: result.saveData,
        usedModel: result.usedModel,
        fallbackNotice: result.fallbackNotice,
      });
    }

    if (body.mode === "custom_start") {
      if (!validateWorldLore(body.worldLore)) {
        return NextResponse.json(
          { error: "世界観データ（worldLore）が不正です。" },
          { status: 400 }
        );
      }

      const playerConfig = body.playerConfig ?? {};

      if (body.useAI) {
        const result = await generateCustomStartInWorld({
          worldLore: body.worldLore,
          referenceFactions: body.referenceFactions,
          playerConfig,
          modelOverride: body.model,
        });
        return NextResponse.json({
          worldLore: body.worldLore,
          saveData: result.saveData,
          usedModel: result.usedModel,
          fallbackNotice: result.fallbackNotice,
        });
      }

      const saveData = createManualCustomSaveData({
        worldLore: body.worldLore,
        referenceFactions: body.referenceFactions,
        playerConfig,
        manualNarrative: body.manualNarrative,
      });

      return NextResponse.json({
        worldLore: body.worldLore,
        saveData,
      });
    }

    return NextResponse.json(
      { error: "不正な生成モードです。" },
      { status: 400 }
    );
  } catch (error) {
    console.error("Scenario generation error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "シナリオ生成中にエラーが発生しました。";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
