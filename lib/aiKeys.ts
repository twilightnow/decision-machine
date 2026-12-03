import { AI_PROVIDERS, getDefaultModel, isAiProvider, type AiProvider } from "./aiModels";

const LS_KEY = "decision-machine-ai-keys";

export type AiKeyEntry = {
  key: string;
  model: string;
};

export type AiKeysState = {
  activeProvider: AiProvider;
  entries: Record<AiProvider, AiKeyEntry>;
};

export type ActiveAiKey = {
  provider: AiProvider;
  apiKey: string;
  model: string;
};

function emptyEntry(provider: AiProvider): AiKeyEntry {
  return { key: "", model: getDefaultModel(provider) };
}

function buildDefaultState(): AiKeysState {
  return {
    activeProvider: "anthropic",
    entries: {
      anthropic: emptyEntry("anthropic"),
      openai: emptyEntry("openai"),
      google: emptyEntry("google"),
      deepseek: emptyEntry("deepseek"),
    },
  };
}

const SERVER_SNAPSHOT: AiKeysState = buildDefaultState();

function normaliseEntry(provider: AiProvider, raw: unknown): AiKeyEntry {
  if (typeof raw === "string") {
    return { key: raw.trim(), model: getDefaultModel(provider) };
  }
  if (raw && typeof raw === "object" && "key" in raw) {
    const entry = raw as Partial<AiKeyEntry>;
    return {
      key: typeof entry.key === "string" ? entry.key.trim() : "",
      model: typeof entry.model === "string" && entry.model ? entry.model : getDefaultModel(provider),
    };
  }
  return emptyEntry(provider);
}

function parseState(raw: string | null): AiKeysState {
  if (!raw) return buildDefaultState();
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const source = (parsed.entries && typeof parsed.entries === "object" ? parsed.entries : parsed) as Record<string, unknown>;
    const entries: Record<AiProvider, AiKeyEntry> = {
      anthropic: normaliseEntry("anthropic", source.anthropic),
      openai: normaliseEntry("openai", source.openai),
      google: normaliseEntry("google", source.google),
      deepseek: normaliseEntry("deepseek", source.deepseek),
    };
    const activeProvider = isAiProvider(parsed.activeProvider)
      ? parsed.activeProvider
      : AI_PROVIDERS.find((p) => entries[p].key !== "") ?? "anthropic";
    return { activeProvider, entries };
  } catch {
    return buildDefaultState();
  }
}

let cachedState: AiKeysState | null = null;
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((fn) => fn());
}

function readState(): AiKeysState {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  if (!cachedState) cachedState = parseState(window.localStorage.getItem(LS_KEY));
  return cachedState;
}

function writeState(next: AiKeysState): void {
  cachedState = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(next));
    } catch {
      // storage unavailable
    }
  }
  notify();
}

export function subscribeAiKeys(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getAiKeysSnapshot(): AiKeysState {
  return readState();
}

export function getServerAiKeysSnapshot(): AiKeysState {
  return SERVER_SNAPSHOT;
}

export function loadActiveAiKey(): ActiveAiKey | null {
  const state = readState();
  const preferred = state.entries[state.activeProvider];
  if (preferred.key.trim()) {
    return {
      provider: state.activeProvider,
      apiKey: preferred.key.trim(),
      model: preferred.model,
    };
  }
  const fallback = AI_PROVIDERS.find((p) => state.entries[p].key.trim() !== "");
  if (!fallback) return null;
  return {
    provider: fallback,
    apiKey: state.entries[fallback].key.trim(),
    model: state.entries[fallback].model,
  };
}

export function setActiveAiProvider(provider: AiProvider): void {
  const state = readState();
  writeState({ ...state, activeProvider: provider });
}

export function saveAiEntry(provider: AiProvider, entry: AiKeyEntry): void {
  const state = readState();
  const normalised = normaliseEntry(provider, entry);
  writeState({
    activeProvider: normalised.key ? provider : state.activeProvider,
    entries: {
      ...state.entries,
      [provider]: normalised,
    },
  });
}

export function clearAiEntry(provider?: AiProvider): void {
  if (!provider) {
    writeState(buildDefaultState());
    return;
  }
  const state = readState();
  writeState({
    ...state,
    entries: {
      ...state.entries,
      [provider]: emptyEntry(provider),
    },
  });
}
