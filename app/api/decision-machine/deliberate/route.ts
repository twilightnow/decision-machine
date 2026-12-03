import { type NextRequest, NextResponse } from "next/server";
import { isAiProvider, type AiProvider } from "@/lib/aiModels";
import { isDimId, isSize, normIntake, norm, normScribe, parseJsonText } from "@/lib/decision-machine/engine";
import { isModelChoice, resolveTierModel } from "@/lib/decision-machine/models";
import type { ModelChoice, RoleId, Size } from "@/lib/decision-machine/types";
import { SUPPORTED_LANGS, type Lang } from "@/lib/i18n";
import { AiCallHttpError, callAi } from "@/lib/server/aiCall";
import { buildDecisionPrompt, EMPTY_BRIEFING } from "@/lib/server/decision-machine/prompts/builder";
import { AppError, handleApiError } from "@/lib/server/errors";
import { logger } from "@/lib/server/logger";
import { checkRateLimit, getClientIp } from "@/lib/server/rate-limit";

const MAX_PROPOSAL_LENGTH = 500;
const MAX_BRIEFING_LENGTH = 4000;
const MAX_CONTEXT_LENGTH = 24_000;

/** 四维输出含逐项评估，篇幅最长 */
const MAX_TOKENS: Record<RoleId, number> = {
  intake: 2048,
  tolerance: 2048,
  objective: 2048,
  options: 3072,
  net_value: 4096,
  scribe: 1024,
};

const USER_TURN = "请按上述要求，只输出 JSON。";

type DeliberateRequest = {
  role: RoleId;
  size: Size;
  lang: Lang;
  proposal: string;
  briefing: string;
  facts: string;
  prior: string;
  decision: string;
  modelChoice: ModelChoice;
  apiKey: string;
  provider: AiProvider;
  model: string | undefined;
};

function isRole(value: unknown): value is RoleId {
  return value === "intake" || value === "scribe" || isDimId(value);
}

function text(value: unknown, field: string, max: number): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw new AppError(`${field} must be a string`);
  const trimmed = value.trim();
  if (trimmed.length > max) throw new AppError(`${field} is too long`);
  return trimmed;
}

function parseBody(body: Record<string, unknown>): DeliberateRequest {
  if (!isRole(body.role)) throw new AppError("invalid role");
  if (!isSize(body.size)) throw new AppError("invalid size");
  const proposal = text(body.proposal, "proposal", MAX_PROPOSAL_LENGTH);
  if (!proposal) throw new AppError("proposal is required");

  return {
    role: body.role,
    size: body.size,
    lang: SUPPORTED_LANGS.includes(body.lang as Lang) ? (body.lang as Lang) : "zh",
    proposal,
    briefing: text(body.briefing, "briefing", MAX_BRIEFING_LENGTH),
    facts: text(body.facts, "facts", MAX_CONTEXT_LENGTH),
    prior: text(body.prior, "prior", MAX_CONTEXT_LENGTH),
    decision: text(body.decision, "decision", MAX_CONTEXT_LENGTH),
    modelChoice: isModelChoice(body.modelChoice) ? body.modelChoice : "auto",
    apiKey: typeof body.apiKey === "string" ? body.apiKey.trim() : "",
    provider: isAiProvider(body.provider) ? body.provider : "anthropic",
    model: typeof body.model === "string" && body.model ? body.model : undefined,
  };
}

function normalize(input: DeliberateRequest, parsed: unknown) {
  if (input.role === "intake") return normIntake(parsed, input.size);
  if (input.role === "scribe") return normScribe(parsed);
  return norm(parsed, input.role);
}

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const { allowed } = await checkRateLimit({
    key: `decision-machine:${ip}`,
    limit: 40,
    windowMs: 60_000,
  });
  if (!allowed) {
    return NextResponse.json({ error: "rate_limit_exceeded" }, { status: 429 });
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) throw new AppError("Invalid request body");
    const input = parseBody(body);

    // 決策機每次审议要调用 5–7 次模型，只接受用户自带密钥（BYOK），不走 Free AI 配额。
    if (!input.apiKey) {
      return NextResponse.json({ error: "API key required" }, { status: 402 });
    }

    const model = resolveTierModel(input.provider, input.role, input.size, input.modelChoice) ?? input.model;
    const prompt = buildDecisionPrompt(
      input.role,
      {
        proposal: input.proposal,
        briefing: input.briefing || EMPTY_BRIEFING[input.lang],
        size: input.size,
        facts: input.facts,
        prior: input.prior,
        decision: input.decision,
      },
      input.lang,
    );

    let raw = "";
    try {
      raw = await callAi({
        provider: input.provider,
        apiKey: input.apiKey,
        model,
        system: prompt.system,
        userMessage: USER_TURN,
        maxTokens: MAX_TOKENS[input.role],
      });
    } catch (error) {
      if (error instanceof AiCallHttpError && error.status === 401) {
        return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
      }
      if (error instanceof AiCallHttpError && error.status === 429) {
        return NextResponse.json({ error: "AI provider quota exceeded" }, { status: 503 });
      }
      logger.error("decision_machine.ai_error", {
        event: "decision_machine.ai_error",
        error,
        context: { role: input.role, status: error instanceof AiCallHttpError ? error.status : undefined },
      });
      return NextResponse.json({ error: "AI service error" }, { status: 502 });
    }

    let data: unknown;
    try {
      data = normalize(input, parseJsonText(raw));
    } catch {
      logger.warn("decision_machine.json_parse_failed", {
        event: "decision_machine.json_parse_failed",
        context: { role: input.role },
      });
      return NextResponse.json({ error: "AI returned invalid JSON" }, { status: 422 });
    }

    return NextResponse.json({ data, model: model ?? null, promptVersion: prompt.promptVersion });
  } catch (error) {
    return handleApiError(error);
  }
}
