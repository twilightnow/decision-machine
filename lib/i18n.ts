export type Lang = "zh" | "ja" | "en";

export const SUPPORTED_LANGS: readonly Lang[] = ["zh", "ja", "en"];

export const LANG_TO_BCP47: Record<Lang, string> = {
  zh: "zh-Hans",
  ja: "ja",
  en: "en",
};

export function detectBrowserLang(): Lang {
  if (typeof navigator === "undefined") return "zh";
  const raw = (navigator.language || "").toLowerCase();
  if (raw.startsWith("ja")) return "ja";
  if (raw.startsWith("en")) return "en";
  return "zh";
}
