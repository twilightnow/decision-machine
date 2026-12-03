import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { RoleId } from "@/lib/decision-machine/types";
import type { Lang } from "@/lib/i18n";

const PROMPT_VERSION = "v3";
const ASSET_ROOT = path.join(process.cwd(), "lib", "server", "decision-machine", "assets", "prompts");

const PROMPT_FILES: Record<RoleId, { promptId: string; file: string }> = {
  intake: { promptId: "decision-machine.intake", file: "intake.v3.md" },
  tolerance: { promptId: "decision-machine.tolerance", file: "tolerance.v3.md" },
  objective: { promptId: "decision-machine.objective", file: "objective.v3.md" },
  options: { promptId: "decision-machine.options", file: "options.v3.md" },
  net_value: { promptId: "decision-machine.net-value", file: "net-value.v3.md" },
  scribe: { promptId: "decision-machine.scribe", file: "scribe.v3.md" },
};

const TEMPLATE_VARS = ["proposal", "briefing", "size", "prior", "facts", "decision"] as const;

export type DecisionPromptVars = Record<(typeof TEMPLATE_VARS)[number], string>;

export type BuiltDecisionPrompt = {
  system: string;
  promptId: string;
  promptVersion: string;
  assetRefs: string[];
  source: "asset";
  output: "json";
  visibility: "server-only";
  templateVars: string[];
};

const OUTPUT_LANGUAGE: Record<Lang, string | null> = { zh: null, ja: "日本語", en: "English" };

/** 未提供情报时填入 briefing 的文字 */
export const EMPTY_BRIEFING: Record<Lang, string> = { zh: "（未提供）", ja: "（未記入）", en: "(none)" };

const templateCache = new Map<RoleId, string>();

function loadPromptTemplate(role: RoleId): string {
  const cached = templateCache.get(role);
  if (cached !== undefined) return cached;
  const fullPath = path.join(ASSET_ROOT, PROMPT_FILES[role].file);
  const content = readFileSync(fullPath, "utf8");
  templateCache.set(role, content);
  return content;
}

/**
 * 单趟替换占位符。用户输入中出现的 {{…}} 原样保留，不会被再次解释。
 */
function fill(template: string, vars: DecisionPromptVars): string {
  return template.replace(
    /\{\{(proposal|briefing|size|prior|facts|decision)\}\}/g,
    (_m, k: keyof DecisionPromptVars) => vars[k],
  );
}

export function buildDecisionPrompt(role: RoleId, vars: DecisionPromptVars, lang: Lang): BuiltDecisionPrompt {
  const entry = PROMPT_FILES[role];
  let system = fill(loadPromptTemplate(role), vars);
  const outLang = OUTPUT_LANGUAGE[lang];
  if (outLang) {
    system += `\n\n# 输出语言（优先于上文的语言要求）\n所有给用户看的文本字段一律使用${outLang}书写，覆盖上文"使用简体中文"的要求。JSON 键名与枚举值保持不变。`;
  }
  return {
    system,
    promptId: entry.promptId,
    promptVersion: PROMPT_VERSION,
    assetRefs: [entry.file],
    source: "asset",
    output: "json",
    visibility: "server-only",
    templateVars: [...TEMPLATE_VARS],
  };
}
