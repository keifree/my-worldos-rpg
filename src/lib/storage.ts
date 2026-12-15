import fs from "node:fs/promises";
import path from "node:path";
import { validateSaveData, validateWorldLore } from "@/lib/validators";
import { SaveData, SlotsRegistry, WorldLore } from "@/types/game";

const DATA_DIR = path.join(process.cwd(), "data");
const SLOTS_DIR = path.join(DATA_DIR, "slots");
const SLOTS_REGISTRY_PATH = path.join(DATA_DIR, "slots.json");

export interface SeedSlotBundle {
  id: string;
  title: string;
  worldLore: WorldLore;
  saveData: SaveData;
}

/**
 * サーバー上に ./data/slots/ が存在する場合のみ読み取り専用で取得する（Vercel 本番では書き込み不可のため読み込みのみ）
 */
export async function readOptionalLocalSeeds(): Promise<{
  activeSlotId?: string;
  slots: SeedSlotBundle[];
}> {
  try {
    const registryRaw = await fs.readFile(SLOTS_REGISTRY_PATH, "utf-8");
    const registry = JSON.parse(registryRaw) as SlotsRegistry;
    const result: SeedSlotBundle[] = [];

    for (const meta of registry.slots ?? []) {
      const safeId = meta.id.replace(/[^a-zA-Z0-9_-]/g, "");
      if (!safeId) continue;
      try {
        const [loreRaw, saveRaw] = await Promise.all([
          fs.readFile(path.join(SLOTS_DIR, safeId, "lore.json"), "utf-8"),
          fs.readFile(path.join(SLOTS_DIR, safeId, "save.json"), "utf-8"),
        ]);
        const worldLore = JSON.parse(loreRaw) as unknown;
        const saveData = JSON.parse(saveRaw) as unknown;
        if (validateWorldLore(worldLore) && validateSaveData(saveData)) {
          result.push({
            id: safeId,
            title: meta.title || worldLore.world_name,
            worldLore,
            saveData,
          });
        }
      } catch {
        // 個別スロット読込失敗はスキップ
      }
    }

    return { activeSlotId: registry.activeSlotId, slots: result };
  } catch {
    return { slots: [] };
  }
}
