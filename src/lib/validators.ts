import { SaveData, WorldLore } from "@/types/game";

export function validateWorldLore(data: unknown): data is WorldLore {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.world_name !== "string" || !obj.world_name.trim()) return false;
  if (typeof obj.gm_rules !== "string") return false;
  if (!Array.isArray(obj.lore_entries)) return false;
  return obj.lore_entries.every(
    (entry) =>
      entry &&
      typeof entry === "object" &&
      typeof (entry as Record<string, unknown>).keyword === "string" &&
      typeof (entry as Record<string, unknown>).description === "string"
  );
}

export function validateSaveData(data: unknown): data is SaveData {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  if (typeof obj.turn !== "number") return false;
  if (typeof obj.date_time !== "string") return false;
  if (!obj.player || typeof obj.player !== "object") return false;
  const player = obj.player as Record<string, unknown>;
  if (typeof player.name !== "string" || typeof player.location !== "string") {
    return false;
  }
  if (!player.resources || typeof player.resources !== "object") return false;
  if (!Array.isArray(player.skills)) return false;
  if (!obj.factions || typeof obj.factions !== "object") return false;
  if (!Array.isArray(obj.active_flags)) return false;
  if (!Array.isArray(obj.news_feed)) return false;
  if (!Array.isArray(obj.memory_summaries)) return false;
  if (!Array.isArray(obj.recent_logs)) return false;
  return true;
}

export interface SlotExportBundle {
  version: 1;
  title?: string;
  worldLore: WorldLore;
  saveData: SaveData;
}

export function validateSlotExportBundle(
  data: unknown
): data is SlotExportBundle {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  return validateWorldLore(obj.worldLore) && validateSaveData(obj.saveData);
}
