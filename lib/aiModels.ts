export type AiProvider = "anthropic" | "openai" | "google" | "deepseek";

export const AI_PROVIDERS: readonly AiProvider[] = ["anthropic", "openai", "google", "deepseek"];

export type AiModelEntry = {
  id: string;
  label: string;
  isDefault: boolean;
};

export const AI_MODELS: Record<AiProvider, AiModelEntry[]> = {
  anthropic: [
    { id: "claude-sonnet-4-20250514", label: "Claude Sonnet 4", isDefault: true },
    { id: "claude-opus-4-1-20250805", label: "Claude Opus 4.1", isDefault: false },
    { id: "claude-3-5-haiku-20241022", label: "Claude 3.5 Haiku", isDefault: false },
  ],
  openai: [
    { id: "gpt-4o", label: "GPT-4o", isDefault: true },
    { id: "gpt-4o-mini", label: "GPT-4o mini", isDefault: false },
    { id: "gpt-4.1", label: "GPT-4.1", isDefault: false },
    { id: "gpt-4.1-mini", label: "GPT-4.1 mini", isDefault: false },
  ],
  google: [
    { id: "gemini-2.5-pro", label: "Gemini 2.5 Pro", isDefault: true },
    { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash", isDefault: false },
  ],
  deepseek: [
    { id: "deepseek-chat", label: "DeepSeek Chat", isDefault: true },
    { id: "deepseek-reasoner", label: "DeepSeek Reasoner", isDefault: false },
  ],
};

export function getDefaultModel(provider: AiProvider): string {
  return AI_MODELS[provider].find((model) => model.isDefault)?.id ?? AI_MODELS[provider][0].id;
}

export function isAiProvider(value: unknown): value is AiProvider {
  return typeof value === "string" && (AI_PROVIDERS as readonly string[]).includes(value);
}
