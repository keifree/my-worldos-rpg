import fs from "node:fs/promises";
import path from "node:path";
import { createDefaultSaveData, DEFAULT_WORLD_LORE } from "@/lib/defaults";
import {
  SaveData,
  SaveSlotMeta,
  SlotsRegistry,
  WorldLore,
} from "@/types/game";

const DATA_DIR = path.join(process.cwd(), "data");
const SLOTS_DIR = path.join(DATA_DIR, "slots");
const SLOTS_REGISTRY_PATH = path.join(DATA_DIR, "slots.json");

// 後方互換用レガシーパス（初回マイグレーション時に参照）
const LEGACY_WORLD_LORE_PATH = path.join(DATA_DIR, "world_lore.json");
const LEGACY_SAVE_SLOT_1_PATH = path.join(DATA_DIR, "save_slot_1.json");

function sanitizeSlotId(slotId: string): string {
  const cleaned = slotId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleaned) {
    throw new Error("不正なスロットIDです。");
  }
  return cleaned;
}

function getSlotPaths(slotId: string) {
  const safeId = sanitizeSlotId(slotId);
  const dir = path.join(SLOTS_DIR, safeId);
  return {
    id: safeId,
    dir,
    lorePath: path.join(dir, "lore.json"),
    savePath: path.join(dir, "save.json"),
  };
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function writeJson(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}

async function readJson<T>(filePath: string): Promise<T> {
  const raw = await fs.readFile(filePath, "utf-8");
  return JSON.parse(raw) as T;
}

function buildSlotMeta(
  id: string,
  title: string,
  lore: WorldLore,
  save: SaveData
): SaveSlotMeta {
  return {
    id,
    title,
    world_name: lore.world_name,
    turn: save.turn,
    date_time: save.date_time,
    updatedAt: new Date().toISOString(),
  };
}

export async function ensureInitialDataFiles(): Promise<void> {
  await fs.mkdir(SLOTS_DIR, { recursive: true });

  if (await fileExists(SLOTS_REGISTRY_PATH)) {
    return;
  }

  // 既存のレガシーファイルがあれば slot_1 へ移行、無ければデフォルト生成
  let initialLore = DEFAULT_WORLD_LORE;
  let initialSave = createDefaultSaveData();

  if (await fileExists(LEGACY_WORLD_LORE_PATH)) {
    try {
      const parsed = await readJson<unknown>(LEGACY_WORLD_LORE_PATH);
      if (validateWorldLore(parsed)) {
        initialLore = parsed;
      }
    } catch {
      // デフォルトにフォールバック
    }
  }

  if (await fileExists(LEGACY_SAVE_SLOT_1_PATH)) {
    try {
      const parsed = await readJson<unknown>(LEGACY_SAVE_SLOT_1_PATH);
      if (validateSaveData(parsed)) {
        initialSave = parsed;
      }
    } catch {
      // デフォルトにフォールバック
    }
  }

  const slot1 = getSlotPaths("slot_1");
  await writeJson(slot1.lorePath, initialLore);
  await writeJson(slot1.savePath, initialSave);

  const registry: SlotsRegistry = {
    activeSlotId: "slot_1",
    slots: [
      buildSlotMeta("slot_1", initialLore.world_name, initialLore, initialSave),
    ],
  };
  await writeJson(SLOTS_REGISTRY_PATH, registry);
}

export async function listSlots(): Promise<SlotsRegistry> {
  await ensureInitialDataFiles();
  return readJson<SlotsRegistry>(SLOTS_REGISTRY_PATH);
}

async function resolveSlotId(slotId?: string): Promise<string> {
  const registry = await listSlots();
  if (slotId) {
    const safe = sanitizeSlotId(slotId);
    const exists = registry.slots.some((s) => s.id === safe);
    if (!exists) {
      throw new Error(`指定されたスロット (${safe}) が見つかりません。`);
    }
    return safe;
  }
  return sanitizeSlotId(registry.activeSlotId);
}

async function syncSlotMeta(
  slotId: string,
  lore: WorldLore,
  save: SaveData
): Promise<SlotsRegistry> {
  const registry = await listSlots();
  const nextSlots = registry.slots.map((slot) =>
    slot.id === slotId
      ? {
          ...slot,
          world_name: lore.world_name,
          turn: save.turn,
          date_time: save.date_time,
          updatedAt: new Date().toISOString(),
        }
      : slot
  );
  const nextRegistry: SlotsRegistry = { ...registry, slots: nextSlots };
  await writeJson(SLOTS_REGISTRY_PATH, nextRegistry);
  return nextRegistry;
}

export async function setActiveSlot(slotId: string): Promise<SlotsRegistry> {
  const safeId = await resolveSlotId(slotId);
  const registry = await listSlots();
  const nextRegistry: SlotsRegistry = {
    ...registry,
    activeSlotId: safeId,
  };
  await writeJson(SLOTS_REGISTRY_PATH, nextRegistry);
  return nextRegistry;
}

export async function readWorldLore(slotId?: string): Promise<WorldLore> {
  const targetId = await resolveSlotId(slotId);
  const { lorePath } = getSlotPaths(targetId);
  return readJson<WorldLore>(lorePath);
}

export async function writeWorldLore(
  lore: WorldLore,
  slotId?: string
): Promise<{ worldLore: WorldLore; registry: SlotsRegistry }> {
  const targetId = await resolveSlotId(slotId);
  const { lorePath, savePath } = getSlotPaths(targetId);
  await writeJson(lorePath, lore);
  const currentSave = await readJson<SaveData>(savePath);
  const registry = await syncSlotMeta(targetId, lore, currentSave);
  return { worldLore: lore, registry };
}

export async function readSaveData(slotId?: string): Promise<SaveData> {
  const targetId = await resolveSlotId(slotId);
  const { savePath } = getSlotPaths(targetId);
  return readJson<SaveData>(savePath);
}

export async function writeSaveData(
  saveData: SaveData,
  slotId?: string
): Promise<{ saveData: SaveData; registry: SlotsRegistry }> {
  const targetId = await resolveSlotId(slotId);
  const { lorePath, savePath } = getSlotPaths(targetId);
  await writeJson(savePath, saveData);
  const currentLore = await readJson<WorldLore>(lorePath);
  const registry = await syncSlotMeta(targetId, currentLore, saveData);
  return { saveData, registry };
}

export async function resetSaveData(
  slotId?: string
): Promise<{ saveData: SaveData; registry: SlotsRegistry }> {
  const initial = createDefaultSaveData();
  return writeSaveData(initial, slotId);
}

export async function readSlotBundle(slotId?: string): Promise<{
  slotId: string;
  worldLore: WorldLore;
  saveData: SaveData;
  registry: SlotsRegistry;
}> {
  const registry = await listSlots();
  const targetId = slotId
    ? await resolveSlotId(slotId)
    : sanitizeSlotId(registry.activeSlotId);
  const [worldLore, saveData] = await Promise.all([
    readWorldLore(targetId),
    readSaveData(targetId),
  ]);
  return { slotId: targetId, worldLore, saveData, registry };
}

export async function createNewSlot(params: {
  title?: string;
  worldLore: WorldLore;
  saveData: SaveData;
  activate?: boolean;
}): Promise<{
  slotId: string;
  worldLore: WorldLore;
  saveData: SaveData;
  registry: SlotsRegistry;
}> {
  const registry = await listSlots();
  const newId = `slot_${Date.now()}`;
  const paths = getSlotPaths(newId);

  await writeJson(paths.lorePath, params.worldLore);
  await writeJson(paths.savePath, params.saveData);

  const meta = buildSlotMeta(
    newId,
    params.title?.trim() || params.worldLore.world_name,
    params.worldLore,
    params.saveData
  );

  const nextRegistry: SlotsRegistry = {
    activeSlotId: params.activate === false ? registry.activeSlotId : newId,
    slots: [meta, ...registry.slots],
  };

  await writeJson(SLOTS_REGISTRY_PATH, nextRegistry);

  return {
    slotId: newId,
    worldLore: params.worldLore,
    saveData: params.saveData,
    registry: nextRegistry,
  };
}

export async function renameSlot(
  slotId: string,
  title: string
): Promise<SlotsRegistry> {
  const targetId = await resolveSlotId(slotId);
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error("スロット名を入力してください。");
  }
  const registry = await listSlots();
  const nextRegistry: SlotsRegistry = {
    ...registry,
    slots: registry.slots.map((s) =>
      s.id === targetId
        ? { ...s, title: trimmed, updatedAt: new Date().toISOString() }
        : s
    ),
  };
  await writeJson(SLOTS_REGISTRY_PATH, nextRegistry);
  return nextRegistry;
}

export async function deleteSlot(slotId: string): Promise<SlotsRegistry> {
  const targetId = await resolveSlotId(slotId);
  const registry = await listSlots();
  if (registry.slots.length <= 1) {
    throw new Error("最後のセーブスロットは削除できません。");
  }

  const nextSlots = registry.slots.filter((s) => s.id !== targetId);
  const nextActive =
    registry.activeSlotId === targetId ? nextSlots[0].id : registry.activeSlotId;

  const { dir } = getSlotPaths(targetId);
  await fs.rm(dir, { recursive: true, force: true });

  const nextRegistry: SlotsRegistry = {
    activeSlotId: nextActive,
    slots: nextSlots,
  };
  await writeJson(SLOTS_REGISTRY_PATH, nextRegistry);
  return nextRegistry;
}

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
