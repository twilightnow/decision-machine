import "server-only";
import { getDefaultModel, type AiProvider } from "@/lib/aiModels";

export type AiMessage = {
  role: "user" | "assistant";
  content: string;
};

export class AiCallHttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "AiCallHttpError";
    this.status = status;
  }
}

type AiCallBaseOptions = {
  provider?: AiProvider;
  apiKey: string;
  model?: string;
  system: string;
  maxTokens?: number;
};

export type AiCallOptions = AiCallBaseOptions &
  (
    | { userMessage: string; messages?: never }
    | { messages: AiMessage[]; userMessage?: never }
  );

const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";
const OPENAI_ENDPOINT = "https://api.openai.com/v1/chat/completions";
const DEEPSEEK_ENDPOINT = "https://api.deepseek.com/v1/chat/completions";
const GOOGLE_API_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

function resolveMessages(options: AiCallOptions): AiMessage[] {
  if ("messages" in options && options.messages) {
    return options.messages;
  }
  return [{ role: "user", content: options.userMessage }];
}

export async function callAi(options: AiCallOptions): Promise<string> {
  const provider = options.provider ?? "anthropic";
  const messages = resolveMessages(options);

  if (provider === "anthropic") {
    return callAnthropic(options.system, messages, options.apiKey, options.model, options.maxTokens);
  }

  if (provider === "google") {
    return callGoogle(options.system, messages, options.apiKey, options.model, options.maxTokens);
  }

  const endpoint = provider === "deepseek" ? DEEPSEEK_ENDPOINT : OPENAI_ENDPOINT;
  return callOpenAiCompat({
    endpoint,
    provider,
    apiKey: options.apiKey,
    model: options.model,
    system: options.system,
    messages,
    maxTokens: options.maxTokens,
  });
}

async function callAnthropic(
  systemPrompt: string,
  messages: AiMessage[],
  apiKey: string,
  model = getDefaultModel("anthropic"),
  maxTokens = 1024,
): Promise<string> {
  const response = await fetch(ANTHROPIC_ENDPOINT, {
    method: "POST",
    headers: {
      "x-api-key": apiKey,
      "anthropic-version": ANTHROPIC_VERSION,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages,
    }),
  });

  if (!response.ok) {
    const err = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new AiCallHttpError(
      response.status,
      `Anthropic API error ${response.status}: ${err?.error?.message ?? response.statusText}`,
    );
  }

  const data = (await response.json()) as { content?: Array<{ type: string; text?: string }> };
  return data.content?.find((block) => block.type === "text")?.text ?? "";
}

type OpenAiCompatOptions = {
  endpoint: string;
  provider: Extract<AiProvider, "openai" | "deepseek">;
  apiKey: string;
  model?: string;
  system: string;
  messages: AiMessage[];
  maxTokens?: number;
};

async function callOpenAiCompat(options: OpenAiCompatOptions): Promise<string> {
  const response = await fetch(options.endpoint, {
    method: "POST",
    headers: {
      authorization: `Bearer ${options.apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      model: options.model ?? getDefaultModel(options.provider),
      temperature: 0.3,
      max_tokens: options.maxTokens,
      messages: [
        { role: "system", content: options.system },
        ...options.messages,
      ],
    }),
  });

  if (!response.ok) {
    const err = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new AiCallHttpError(
      response.status,
      `AI API error ${response.status}: ${err?.error?.message ?? response.statusText}`,
    );
  }

  const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return data.choices?.[0]?.message?.content ?? "";
}

async function callGoogle(
  systemPrompt: string,
  messages: AiMessage[],
  apiKey: string,
  model = getDefaultModel("google"),
  maxTokens = 1024,
): Promise<string> {
  const url = `${GOOGLE_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: messages.map((message) => ({
        role: message.role === "assistant" ? "model" : "user",
        parts: [{ text: message.content }],
      })),
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: maxTokens,
      },
    }),
  });

  if (!response.ok) {
    const err = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new AiCallHttpError(
      response.status,
      `Gemini API error ${response.status}: ${err?.error?.message ?? response.statusText}`,
    );
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("") ?? "";
}
