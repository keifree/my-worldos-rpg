import { createDefaultSaveData, DEFAULT_WORLD_LORE } from "@/lib/defaults";
import {
  validateSaveData,
  validateSlotExportBundle,
} from "@/lib/validators";
import {
  SaveData,
  SaveSlotMeta,
  SlotsRegistry,
  WorldLore,
} from "@/types/game";

const REGISTRY_KEY = "worldos_registry_v1";
const LORE_KEY_PREFIX = "worldos_lore_v1_";
const SAVE_KEY_PREFIX = "worldos_save_v1_";

function loreKey(slotId: string): string {
  return `${LORE_KEY_PREFIX}${slotId}`;
}

function saveKey(slotId: string): string {
  return `${SAVE_KEY_PREFIX}${slotId}`;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  window.localStorage.setItem(key, JSON.stringify(value));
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

export async function initializeAndLoadClientState(): Promise<{
  worldLore: WorldLore;
  saveData: SaveData;
  registry: SlotsRegistry;
}> {
  let registry = readJson<SlotsRegistry>(REGISTRY_KEY);

  if (!registry || !Array.isArray(registry.slots) || registry.slots.length === 0) {
    // 初回アクセス時: サーバーに ./data/slots/ がある場合は初期データとして取り込む
    let seededSlots: Array<{
      id: string;
      title: string;
      worldLore: WorldLore;
      saveData: SaveData;
    }> = [];
    let seedActiveId: string | undefined;

    try {
      const res = await fetch("/api/local-seed");
      if (res.ok) {
        const data = (await res.json()) as {
          activeSlotId?: string;
          slots?: typeof seededSlots;
        };
        if (Array.isArray(data.slots) && data.slots.length > 0) {
          seededSlots = data.slots;
          seedActiveId = data.activeSlotId;
        }
      }
    } catch {
      // ネットワークエラー時はデフォルトサンプルにフォールバック
    }

    if (seededSlots.length > 0) {
      const metas: SaveSlotMeta[] = [];
      for (const s of seededSlots) {
        writeJson(loreKey(s.id), s.worldLore);
        writeJson(saveKey(s.id), s.saveData);
        metas.push(buildSlotMeta(s.id, s.title, s.worldLore, s.saveData));
      }
      registry = {
        activeSlotId:
          seedActiveId && metas.some((m) => m.id === seedActiveId)
            ? seedActiveId
            : metas[0].id,
        slots: metas,
      };
      writeJson(REGISTRY_KEY, registry);
    } else {
      const defaultLore = DEFAULT_WORLD_LORE;
      const defaultSave = createDefaultSaveData();
      writeJson(loreKey("slot_1"), defaultLore);
      writeJson(saveKey("slot_1"), defaultSave);
      registry = {
        activeSlotId: "slot_1",
        slots: [
          buildSlotMeta(
            "slot_1",
            defaultLore.world_name,
            defaultLore,
            defaultSave
          ),
        ],
      };
      writeJson(REGISTRY_KEY, registry);
    }
  }

  const activeId = registry.slots.some((s) => s.id === registry!.activeSlotId)
    ? registry.activeSlotId
    : registry.slots[0].id;

  const worldLore =
    readJson<WorldLore>(loreKey(activeId)) ?? DEFAULT_WORLD_LORE;
  const saveData =
    readJson<SaveData>(saveKey(activeId)) ?? createDefaultSaveData();

  return { worldLore, saveData, registry };
}

export function switchClientSlot(slotId: string): {
  worldLore: WorldLore;
  saveData: SaveData;
  registry: SlotsRegistry;
} {
  const registry = readJson<SlotsRegistry>(REGISTRY_KEY);
  if (!registry || !registry.slots.some((s) => s.id === slotId)) {
    throw new Error("指定されたスロットが見つかりません。");
  }
  const nextRegistry: SlotsRegistry = { ...registry, activeSlotId: slotId };
  writeJson(REGISTRY_KEY, nextRegistry);

  const worldLore =
    readJson<WorldLore>(loreKey(slotId)) ?? DEFAULT_WORLD_LORE;
  const saveData =
    readJson<SaveData>(saveKey(slotId)) ?? createDefaultSaveData();

  return { worldLore, saveData, registry: nextRegistry };
}

export function saveClientTurn(
  slotId: string,
  saveData: SaveData
): SlotsRegistry {
  writeJson(saveKey(slotId), saveData);
  const registry = readJson<SlotsRegistry>(REGISTRY_KEY);
  if (!registry) {
    throw new Error("スロット管理データが見つかりません。");
  }
  const nextRegistry: SlotsRegistry = {
    ...registry,
    slots: registry.slots.map((s) =>
      s.id === slotId
        ? {
            ...s,
            turn: saveData.turn,
            date_time: saveData.date_time,
            updatedAt: new Date().toISOString(),
          }
        : s
    ),
  };
  writeJson(REGISTRY_KEY, nextRegistry);
  return nextRegistry;
}

export function saveClientLore(
  slotId: string,
  worldLore: WorldLore
): SlotsRegistry {
  writeJson(loreKey(slotId), worldLore);
  const registry = readJson<SlotsRegistry>(REGISTRY_KEY);
  if (!registry) {
    throw new Error("スロット管理データが見つかりません。");
  }
  const nextRegistry: SlotsRegistry = {
    ...registry,
    slots: registry.slots.map((s) =>
      s.id === slotId
        ? {
            ...s,
            world_name: worldLore.world_name,
            updatedAt: new Date().toISOString(),
          }
        : s
    ),
  };
  writeJson(REGISTRY_KEY, nextRegistry);
  return nextRegistry;
}

export function createClientSlot(params: {
  title?: string;
  worldLore: WorldLore;
  saveData: SaveData;
  activate?: boolean;
}): {
  slotId: string;
  worldLore: WorldLore;
  saveData: SaveData;
  registry: SlotsRegistry;
} {
  const registry = readJson<SlotsRegistry>(REGISTRY_KEY) ?? {
    activeSlotId: "slot_1",
    slots: [],
  };
  const slotId = `slot_${Date.now()}`;
  writeJson(loreKey(slotId), params.worldLore);
  writeJson(saveKey(slotId), params.saveData);

  const meta = buildSlotMeta(
    slotId,
    params.title?.trim() || params.worldLore.world_name,
    params.worldLore,
    params.saveData
  );

  const nextRegistry: SlotsRegistry = {
    activeSlotId: params.activate === false ? registry.activeSlotId : slotId,
    slots: [meta, ...registry.slots],
  };
  writeJson(REGISTRY_KEY, nextRegistry);

  return {
    slotId,
    worldLore: params.worldLore,
    saveData: params.saveData,
    registry: nextRegistry,
  };
}

export function renameClientSlot(
  slotId: string,
  title: string
): SlotsRegistry {
  const trimmed = title.trim();
  if (!trimmed) {
    throw new Error("スロット名を入力してください。");
  }
  const registry = readJson<SlotsRegistry>(REGISTRY_KEY);
  if (!registry) {
    throw new Error("スロット管理データが見つかりません。");
  }
  const nextRegistry: SlotsRegistry = {
    ...registry,
    slots: registry.slots.map((s) =>
      s.id === slotId
        ? { ...s, title: trimmed, updatedAt: new Date().toISOString() }
        : s
    ),
  };
  writeJson(REGISTRY_KEY, nextRegistry);
  return nextRegistry;
}

export function deleteClientSlot(slotId: string): {
  worldLore: WorldLore;
  saveData: SaveData;
  registry: SlotsRegistry;
} {
  const registry = readJson<SlotsRegistry>(REGISTRY_KEY);
  if (!registry || registry.slots.length <= 1) {
    throw new Error("最後のセーブスロットは削除できません。");
  }

  window.localStorage.removeItem(loreKey(slotId));
  window.localStorage.removeItem(saveKey(slotId));

  const nextSlots = registry.slots.filter((s) => s.id !== slotId);
  const nextActiveId =
    registry.activeSlotId === slotId ? nextSlots[0].id : registry.activeSlotId;

  const nextRegistry: SlotsRegistry = {
    activeSlotId: nextActiveId,
    slots: nextSlots,
  };
  writeJson(REGISTRY_KEY, nextRegistry);

  const worldLore =
    readJson<WorldLore>(loreKey(nextActiveId)) ?? DEFAULT_WORLD_LORE;
  const saveData =
    readJson<SaveData>(saveKey(nextActiveId)) ?? createDefaultSaveData();

  return { worldLore, saveData, registry: nextRegistry };
}

export function importClientJson(
  activeSlotId: string,
  parsed: unknown
): {
  mode: "bundle" | "save_only";
  worldLore?: WorldLore;
  saveData: SaveData;
  registry: SlotsRegistry;
} {
  if (validateSlotExportBundle(parsed)) {
    const created = createClientSlot({
      title: parsed.title || parsed.worldLore.world_name,
      worldLore: parsed.worldLore,
      saveData: parsed.saveData,
      activate: true,
    });
    return {
      mode: "bundle",
      worldLore: created.worldLore,
      saveData: created.saveData,
      registry: created.registry,
    };
  }

  if (validateSaveData(parsed)) {
    const registry = saveClientTurn(activeSlotId, parsed);
    return {
      mode: "save_only",
      saveData: parsed,
      registry,
    };
  }

  throw new Error(
    "無効な JSON 形式です。WorldOS のセーブデータまたはスロットバックアップファイルを選択してください。"
  );
}

export function createSlotExportPayload(
  title: string,
  worldLore: WorldLore,
  saveData: SaveData
) {
  return {
    version: 1,
    title,
    worldLore,
    saveData,
  };
}
