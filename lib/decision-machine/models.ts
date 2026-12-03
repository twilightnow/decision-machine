import type { AiProvider } from "../aiModels.ts";
import type { ModelChoice, ModelTier, RoleId, Size } from "./types.ts";

export const MODEL_CHOICES: readonly ModelChoice[] = ["auto", "quick", "default", "complex", "key"];

/**
 * 方案的三档（快速 / 标准 / 强力）映射到本站 aiModels 中各服务商已登记的模型。
 * 服务商只有两档时，强力档与标准档取同一档里推理更强的一个。
 */
export const TIER_MODELS: Record<AiProvider, Record<ModelTier, string>> = {
  anthropic: {
    quick: "claude-3-5-haiku-20241022",
    default: "claude-sonnet-4-20250514",
    complex: "claude-opus-4-1-20250805",
  },
  openai: { quick: "gpt-4o-mini", default: "gpt-4o", complex: "gpt-4.1" },
  google: { quick: "gemini-2.5-flash", default: "gemini-2.5-pro", complex: "gemini-2.5-pro" },
  deepseek: { quick: "deepseek-chat", default: "deepseek-chat", complex: "deepseek-reasoner" },
};

export function isModelChoice(value: unknown): value is ModelChoice {
  return typeof value === "string" && (MODEL_CHOICES as readonly string[]).includes(value);
}

/** 自动档：情报整理与书记用快速档，四维用标准档，关键规模的四维用强力档 */
export function autoTier(role: RoleId, size: Size): ModelTier {
  if (role === "intake" || role === "scribe") return "quick";
  return size === "critical" ? "complex" : "default";
}

/**
 * 返回本次调用使用的模型 id；choice 为 "key" 时返回 undefined，由调用方沿用密钥设定的模型。
 */
export function resolveTierModel(provider: AiProvider, role: RoleId, size: Size, choice: ModelChoice): string | undefined {
  if (choice === "key") return undefined;
  const tier = choice === "auto" ? autoTier(role, size) : choice;
  return TIER_MODELS[provider][tier];
}
