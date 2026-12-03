import { isModelChoice } from "@/lib/decision-machine/models";
import type {
  DimId,
  DimResults,
  IntakeFacts,
  LangChoice,
  LayoutVariant,
  ModelChoice,
  RoleId,
  ScribeResult,
  Size,
  VerdictKind,
} from "@/lib/decision-machine/types";

const SETTINGS_KEY = "decision-machine-settings";
const HISTORY_KEY = "decision-machine-history";
export const MAX_HISTORY = 12;

export type DmSettings = {
  layout: LayoutVariant;
  lang: LangChoice;
  models: Partial<Record<RoleId, ModelChoice>>;
};

export type DmHistoryEntry = {
  id: string;
  at: number;
  q: string;
  ctx: string;
  size: Size;
  run: DimId[];
  res: DimResults;
  kind: VerdictKind;
  facts: IntakeFacts | null;
  scribe: ScribeResult | null;
};

export const DEFAULT_SETTINGS: DmSettings = { layout: "A", lang: "auto", models: {} };

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadSettings(): DmSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  const raw = safeParse<Partial<DmSettings>>(localStorage.getItem(SETTINGS_KEY), {});
  const models: DmSettings["models"] = {};
  if (raw.models && typeof raw.models === "object") {
    for (const [k, v] of Object.entries(raw.models)) if (isModelChoice(v)) models[k as RoleId] = v;
  }
  return {
    layout: raw.layout === "B" ? "B" : "A",
    lang: raw.lang === "zh" || raw.lang === "ja" || raw.lang === "en" ? raw.lang : "auto",
    models,
  };
}

let cachedSettings: DmSettings | null = null;
const settingsListeners = new Set<() => void>();

/** useSyncExternalStore 用：订阅设定变化 */
export function subscribeSettings(listener: () => void): () => void {
  settingsListeners.add(listener);
  return () => settingsListeners.delete(listener);
}

/** useSyncExternalStore 用：客户端快照（首次读取后缓存） */
export function getSettingsSnapshot(): DmSettings {
  if (!cachedSettings) cachedSettings = loadSettings();
  return cachedSettings;
}

/** useSyncExternalStore 用：服务端快照 */
export function getServerSettingsSnapshot(): DmSettings {
  return DEFAULT_SETTINGS;
}

export function saveSettings(settings: DmSettings): void {
  cachedSettings = settings;
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // 无法写入时设定只在本次有效
  }
  settingsListeners.forEach((listener) => listener());
}

export function loadHistory(): DmHistoryEntry[] {
  if (typeof window === "undefined") return [];
  const list = safeParse<DmHistoryEntry[]>(localStorage.getItem(HISTORY_KEY), []);
  return Array.isArray(list) ? list.filter((e) => e && typeof e.q === "string" && Array.isArray(e.run)) : [];
}

export function saveHistoryEntry(entry: DmHistoryEntry): DmHistoryEntry[] {
  const next = [entry, ...loadHistory().filter((e) => e.id !== entry.id)].slice(0, MAX_HISTORY);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // 存储已满或被禁用时只保留本次显示
  }
  return next;
}

export function clearHistory(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // 忽略
  }
}
