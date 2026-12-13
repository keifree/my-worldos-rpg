import { NextRequest, NextResponse } from "next/server";
import {
  generateTurnOutcome,
  normalizeFactionsArray,
  normalizeResourcesArray,
} from "@/lib/gemini";
import { readSaveData, readWorldLore, writeSaveData } from "@/lib/storage";
import { NewsItem, SaveData } from "@/types/game";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      action?: string;
      slotId?: string;
    };
    const action = body.action?.trim();

    if (!action) {
      return NextResponse.json(
        { error: "行動内容を入力してください。" },
        { status: 400 }
      );
    }

    const [worldLore, currentSave] = await Promise.all([
      readWorldLore(body.slotId),
      readSaveData(body.slotId),
    ]);

    const outcome = await generateTurnOutcome(worldLore, currentSave, action);

    const nextTurn = currentSave.turn + 1;
    const nextResources = normalizeResourcesArray(
      outcome.updated_state.player.resources
    );
    const nextFactions = normalizeFactionsArray(outcome.updated_state.factions);

    const nextChoices = (outcome.choices ?? []).slice(0, 3);
    while (nextChoices.length < 3) {
      nextChoices.push("周囲の状況をさらに詳しく調査する");
    }

    const newNewsItems: NewsItem[] = (outcome.world_news ?? []).map(
      (news, index) => ({
        id: `turn-${nextTurn}-news-${index}-${Date.now()}`,
        turn: nextTurn,
        date_time: outcome.updated_state.date_time,
        category: news.category || "NEWS",
        source: news.source || "World Feed",
        content: news.content,
      })
    );

    const trimmedSummary =
      outcome.turn_summary.trim().length > 100
        ? `${outcome.turn_summary.trim().slice(0, 97)}...`
        : outcome.turn_summary.trim();

    const updatedSave: SaveData = {
      turn: nextTurn,
      date_time: outcome.updated_state.date_time || currentSave.date_time,
      player: {
        name: outcome.updated_state.player.name || currentSave.player.name,
        location:
          outcome.updated_state.player.location || currentSave.player.location,
        status_summary:
          outcome.updated_state.player.status_summary ||
          currentSave.player.status_summary,
        resources:
          Object.keys(nextResources).length > 0
            ? nextResources
            : currentSave.player.resources,
        skills:
          outcome.updated_state.player.skills?.length > 0
            ? outcome.updated_state.player.skills
            : currentSave.player.skills,
      },
      factions:
        Object.keys(nextFactions).length > 0
          ? nextFactions
          : currentSave.factions,
      active_flags: outcome.updated_state.active_flags ?? currentSave.active_flags,
      news_feed: [...newNewsItems, ...currentSave.news_feed].slice(0, 50),
      memory_summaries: [
        ...currentSave.memory_summaries,
        {
          turn: nextTurn,
          summary: trimmedSummary,
        },
      ],
      recent_logs: [
        ...currentSave.recent_logs,
        {
          turn: nextTurn,
          date_time: outcome.updated_state.date_time || currentSave.date_time,
          player_action: action,
          narrative: outcome.narrative,
          choices: nextChoices,
        },
      ].slice(-30),
    };

    const { registry } = await writeSaveData(updatedSave, body.slotId);

    return NextResponse.json({
      saveData: updatedSave,
      slotsRegistry: registry,
      turnSummary: trimmedSummary,
    });
  } catch (error) {
    console.error("Turn progression error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "ターン進行中にエラーが発生しました。";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
