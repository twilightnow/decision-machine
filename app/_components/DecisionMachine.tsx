"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import {
  clearAiEntry,
  getAiKeysSnapshot,
  getServerAiKeysSnapshot,
  saveAiEntry,
  setActiveAiProvider,
  subscribeAiKeys,
} from "@/lib/aiKeys";
import { AI_MODELS, AI_PROVIDERS, type AiProvider } from "@/lib/aiModels";
import { SIZE_DIMS, SIZE_IDS } from "@/lib/decision-machine/engine";
import { DM_STRINGS, fmt, MOTTO_KJV, type DmStrings } from "@/lib/decision-machine/i18n";
import { MODEL_CHOICES } from "@/lib/decision-machine/models";
import {
  getServerSettingsSnapshot,
  getSettingsSnapshot,
  saveSettings,
  subscribeSettings,
  type DmSettings,
} from "@/lib/decision-machine/storage";
import type { DimId, LangChoice, RoleId, Size } from "@/lib/decision-machine/types";
import { detectBrowserLang, LANG_TO_BCP47, type Lang } from "@/lib/i18n";
import AskModal from "./AskModal";
import Diagram from "./Diagram";
import { AlertBar, Console, HazardStripe, Vignette } from "./RunChrome";
import Seats from "./Seats";
import { useDeliberation } from "./useDeliberation";
import VerdictPanel from "./VerdictPanel";
import { bigFont, CORE_COLOR, CUT_CORNERS, FONT_MONO, FONT_SERIF } from "./visual";

const ROLES: RoleId[] = ["intake", "tolerance", "objective", "options", "net_value", "scribe"];
const LANG_CHOICES: [LangChoice, string | null][] = [
  ["auto", null],
  ["zh", "中文"],
  ["ja", "日本語"],
  ["en", "English"],
];

const PROVIDER_LABELS: Record<AiProvider, string> = {
  anthropic: "Anthropic",
  openai: "OpenAI",
  google: "Google",
  deepseek: "DeepSeek",
};

const KEY_UI: Record<
  Lang,
  {
    section: string;
    keyPlaceholder: string;
    show: string;
    hide: string;
    clear: string;
    defaultModel: string;
    hint: string;
  }
> = {
  zh: {
    section: "API KEY / 密钥（BYOK）",
    keyPlaceholder: "输入该服务商的 API Key",
    show: "显示",
    hide: "隐藏",
    clear: "清除",
    defaultModel: "默认模型",
    hint: "仅保存在本浏览器，随审议请求发送到本地后端，服务端不落盘。",
  },
  ja: {
    section: "API KEY（BYOK）",
    keyPlaceholder: "プロバイダーの API キーを入力",
    show: "表示",
    hide: "隠す",
    clear: "消去",
    defaultModel: "標準モデル",
    hint: "このブラウザのみに保存され、審議時にサーバー経由で送信されます（サーバー側には保存しません）。",
  },
  en: {
    section: "API KEY (BYOK)",
    keyPlaceholder: "Enter API key for this provider",
    show: "Show",
    hide: "Hide",
    clear: "Clear",
    defaultModel: "Default model",
    hint: "Stored only in this browser and sent per deliberation request; never persisted on the server.",
  },
};

const subscribeNoop = () => () => {};
const getServerBrowserLang = (): Lang => "zh";

function roleName(role: RoleId, t: DmStrings) {
  return role === "intake" || role === "scribe" ? t.roles[role] : t.dims[role][0];
}

function autosize(el: HTMLTextAreaElement | null) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + 2}px`;
}

type PopId = "help" | "set";

function Popover({ id, open, label, onToggle, summary, children }: { id: PopId; open: boolean; label: string; onToggle: (id: PopId) => void; summary: ReactNode; children: ReactNode }) {
  return (
    <div className="relative">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => onToggle(id)}
        className="grid h-[34px] w-[34px] place-items-center rounded-full border-[1.5px] text-[17px] font-bold"
        style={open ? { borderColor: "var(--dm-hi)", background: "var(--dm-hi)", color: "var(--dm-black)" } : { borderColor: "var(--dm-hi)", color: "var(--dm-hi)" }}
      >
        {summary}
      </button>
      {open && (
        <div
          className="absolute right-0 top-[calc(100%+10px)] z-40 max-h-[calc(100vh-110px)] w-[min(420px,calc(100vw-32px))] overflow-y-auto border border-l-4 px-4 py-3.5 text-sm leading-[1.7]"
          style={{ background: "var(--dm-pop)", borderColor: "var(--dm-hi)", color: "var(--dm-txt)", boxShadow: "0 10px 30px var(--dm-shade)" }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function SegGroup<T extends string>({ name, value, options, onChange, cols }: { name: string; value: T; options: [T, string][]; onChange: (v: T) => void; cols: 2 | 4 }) {
  return (
    <div role="radiogroup" className={`mb-3.5 grid gap-1.5 ${cols === 4 ? "grid-cols-4" : "grid-cols-2"}`}>
      {options.map(([v, label]) => {
        const on = v === value;
        return (
          <label key={v} className="cursor-pointer">
            <input type="radio" name={name} value={v} checked={on} onChange={() => onChange(v)} className="peer absolute opacity-0" />
            <span
              className={`block border px-2.5 py-2 text-[13px] peer-focus-visible:outline peer-focus-visible:outline-2 ${cols === 4 ? "px-1 text-center" : ""}`}
              style={on ? { borderColor: "var(--dm-hi)", background: "var(--dm-sel)", color: "var(--dm-txt)", outlineColor: "var(--dm-warn)" } : { borderColor: "var(--dm-line)", color: "var(--dm-ink)", outlineColor: "var(--dm-warn)" }}
            >
              {label}
            </span>
          </label>
        );
      })}
    </div>
  );
}

const PH = ({ children }: { children: string }) => (
  <p className="mb-2 mt-1 text-xs tracking-[0.15em]" style={{ color: "var(--dm-hi)", fontFamily: FONT_MONO }}>
    {children}
  </p>
);

export default function DecisionMachine() {
  const browserLang = useSyncExternalStore(subscribeNoop, detectBrowserLang, getServerBrowserLang);
  const settings = useSyncExternalStore(subscribeSettings, getSettingsSnapshot, getServerSettingsSnapshot);
  const aiKeys = useSyncExternalStore(subscribeAiKeys, getAiKeysSnapshot, getServerAiKeysSnapshot);
  const lang: Lang = settings.lang === "auto" ? browserLang : settings.lang;
  const t = DM_STRINGS[lang];
  const kt = KEY_UI[lang];
  const en = lang === "en";

  const [q, setQ] = useState("");
  const [ctx, setCtx] = useState("");
  const [briefOpen, setBriefOpen] = useState(false);
  const [size, setSize] = useState<Size>("medium");
  const [pop, setPop] = useState<PopId | null>(null);
  const [detOpen, setDetOpen] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const activeProvider = aiKeys.activeProvider;
  const activeEntry = aiKeys.entries[activeProvider];

  const mainRef = useRef<HTMLElement>(null);
  const figRef = useRef<HTMLDivElement>(null);
  const qRef = useRef<HTMLTextAreaElement>(null);
  const ctxRef = useRef<HTMLTextAreaElement>(null);
  const toolsRef = useRef<HTMLDivElement>(null);

  const dm = useDeliberation({ t, lang, settings });
  const running = dm.busy && !dm.questions;

  useEffect(() => {
    document.documentElement.dataset.lang = lang;
    document.documentElement.lang = LANG_TO_BCP47[lang];
  }, [lang]);

  useEffect(() => {
    autosize(qRef.current);
    autosize(ctxRef.current);
  }, [q, ctx, briefOpen, lang]);

  useEffect(() => {
    if (!pop) return;
    const onDown = (e: PointerEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) setPop(null);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setPop(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [pop]);

  const updateSettings = useCallback((patch: Partial<DmSettings>) => {
    saveSettings({ ...getSettingsSnapshot(), ...patch });
  }, []);

  const start = useCallback(
    (briefing: string) => {
      if (!q.trim()) {
        dm.setMsg(t.m_noq);
        return;
      }
      requestAnimationFrame(() => figRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
      void dm.deliberate(q.trim(), briefing.trim(), size, (next) => {
        setCtx(next);
        setBriefOpen(true);
      });
    },
    [dm, q, size, t.m_noq],
  );

  const onQKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      start(ctx);
    }
  };

  const onSize = (s: Size) => {
    setSize(s);
    dm.resetForSize(s);
  };

  const onResubmit = (supplement: string) => {
    const next = `${ctx.trim()}\n${t.sup_tag}\n${supplement}`.trim();
    setCtx(next);
    setBriefOpen(true);
    start(next);
  };

  const onChip = (id: DimId) => {
    setDetOpen(true);
    requestAnimationFrame(() => document.getElementById(`dm-seat-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };

  const shownRun = dm.runDims.length ? dm.runDims : SIZE_DIMS[size];
  const reported = shownRun.filter((id) => dm.res[id]).length;
  const keyError = dm.errorCode === "no_api_key" || dm.errorCode === "invalid_api_key";

  return (
    <main
      ref={mainRef}
      className="dm-machine relative flex-1 overflow-y-auto overflow-x-clip pb-[60vh] text-base leading-[1.6]"
      style={{
        background: "var(--dm-bg)",
        color: "var(--dm-ink)",
        backgroundImage: `linear-gradient(var(${running ? "--dm-grid-hot" : "--dm-grid"}) 1px,transparent 1px),linear-gradient(90deg,var(${running ? "--dm-grid-hot" : "--dm-grid"}) 1px,transparent 1px)`,
        backgroundSize: "48px 48px",
      }}
    >
      {running && dm.startedAt !== null && <AlertBar title={t.tbar} stage={dm.stage} progress={dm.progress} startedAt={dm.startedAt} />}
      <Vignette running={running} alarm={dm.alarm} />
      <HazardStripe running={running} alarm={dm.alarm} />

      <section className="px-[max(5vw,16px)] py-[clamp(20px,3.5vw,48px)]">
        <div className="mx-auto max-w-[1240px]">
          <div className="relative flex flex-wrap items-end justify-between gap-4 border-b-2 pb-2.5" style={{ borderColor: "var(--dm-hi)" }}>
            <div className="flex flex-wrap items-end gap-[18px]">
              <h1 className="m-0 origin-bottom-left scale-y-[1.15] text-[clamp(40px,7vw,68px)] font-extrabold leading-none" style={{ color: "var(--dm-hi)", fontFamily: FONT_SERIF }}>
                決策機
              </h1>
              <span
                className="origin-bottom-left translate-y-[0.17em] scale-y-[1.15] border-[3px] px-2 text-[clamp(40px,7vw,72px)] font-extrabold leading-none tracking-[0.02em]"
                style={{ color: "var(--dm-hi)", borderColor: "var(--dm-hi)", fontFamily: FONT_MONO }}
              >
                002
              </span>
            </div>
            <div ref={toolsRef} className="ml-auto flex gap-2.5 self-center">
              <Popover id="help" open={pop === "help"} label={t.help_aria} onToggle={(id) => setPop((p) => (p === id ? null : id))} summary="?">
                <p className="mb-2">{t.help_intro}</p>
                <ul className="mb-2.5 list-disc pl-5">
                  {(["tolerance", "objective", "options", "net_value"] as DimId[]).map((id) => (
                    <li key={id} className="my-0.5">
                      <b style={{ color: "var(--dm-hi)" }}>{t.dims[id][0]}</b>
                      {en ? ": " : "："}
                      {t.help_dims[id]}
                    </li>
                  ))}
                </ul>
                <p className="mb-2">{t.help_intake}</p>
                <p className="mb-2">{t.help_rules}</p>
                <p className="mb-2">{t.help_scale}</p>
                <p className="m-0" style={{ color: "var(--dm-dim)" }}>
                  {t.help_disclaimer}
                </p>
              </Popover>
              <Popover
                id="set"
                open={pop === "set"}
                label={t.set_aria}
                onToggle={(id) => setPop((p) => (p === id ? null : id))}
                summary={
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
                    <path
                      fill="currentColor"
                      transform="translate(-1 0)"
                      d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-1.7-1L15 3.5h-4l-.4 2.5a7.6 7.6 0 0 0-1.7 1l-2.4-1-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 1.7 1l.4 2.5h4l.4-2.5a7.6 7.6 0 0 0 1.7-1l2.4 1 2-3.4zM13 15.2A3.2 3.2 0 1 1 13 8.8a3.2 3.2 0 0 1 0 6.4z"
                    />
                  </svg>
                }
              >
                <PH>{kt.section}</PH>
                <SegGroup
                  name="dm-provider"
                  cols={2}
                  value={activeProvider}
                  options={AI_PROVIDERS.map((p) => [p, PROVIDER_LABELS[p]])}
                  onChange={(p) => setActiveAiProvider(p)}
                />
                <div className="mb-2 flex gap-1.5">
                  <input
                    id="dm-apikey"
                    type={showKey ? "text" : "password"}
                    autoComplete="off"
                    spellCheck={false}
                    value={activeEntry.key}
                    onChange={(e) => saveAiEntry(activeProvider, { ...activeEntry, key: e.target.value })}
                    placeholder={kt.keyPlaceholder}
                    className="min-h-9 min-w-0 flex-1 border px-2.5 py-1.5 text-sm"
                    style={{ background: "var(--dm-black)", color: "var(--dm-txt)", borderColor: "var(--dm-line)", fontFamily: FONT_MONO }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowKey((v) => !v)}
                    className="min-h-9 border px-2 text-xs"
                    style={{ borderColor: "var(--dm-line)", color: "var(--dm-ink)" }}
                  >
                    {showKey ? kt.hide : kt.show}
                  </button>
                  {activeEntry.key && (
                    <button
                      type="button"
                      onClick={() => clearAiEntry(activeProvider)}
                      className="min-h-9 border px-2 text-xs"
                      style={{ borderColor: "var(--dm-line)", color: "var(--dm-dim)" }}
                    >
                      {kt.clear}
                    </button>
                  )}
                </div>
                <div className="mb-3 grid grid-cols-[5.5em_minmax(0,1fr)] items-center gap-2">
                  <label htmlFor="dm-key-model" className="text-[13px]" style={{ color: "var(--dm-txt)" }}>
                    {kt.defaultModel}
                  </label>
                  <select
                    id="dm-key-model"
                    value={activeEntry.model}
                    onChange={(e) => saveAiEntry(activeProvider, { ...activeEntry, model: e.target.value })}
                    className="min-h-9 w-full border px-2 py-1.5 text-sm"
                    style={{ background: "var(--dm-black)", color: "var(--dm-txt)", borderColor: "var(--dm-line)" }}
                  >
                    {AI_MODELS[activeProvider].map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="mb-3 text-xs" style={{ color: "var(--dm-dim)" }}>
                  {kt.hint}
                </p>
                <PH>{t.set_lang}</PH>
                <SegGroup
                  name="dm-lang"
                  cols={4}
                  value={settings.lang}
                  options={LANG_CHOICES.map(([v, label]) => [v, label ?? t.lang_auto])}
                  onChange={(v) => updateSettings({ lang: v })}
                />
                <PH>{t.set_layout}</PH>
                <SegGroup
                  name="dm-layout"
                  cols={2}
                  value={settings.layout}
                  options={[
                    ["A", t.lay_A],
                    ["B", t.lay_B],
                  ]}
                  onChange={(v) => updateSettings({ layout: v })}
                />
                <PH>{t.set_model}</PH>
                {ROLES.map((role) => (
                  <div key={role} className="my-1.5 grid grid-cols-[5.5em_minmax(0,1fr)] items-center gap-2">
                    <label htmlFor={`dm-m-${role}`} className="text-[13px]" style={{ color: "var(--dm-txt)" }}>
                      {roleName(role, t)}
                    </label>
                    <select
                      id={`dm-m-${role}`}
                      value={settings.models[role] ?? "auto"}
                      onChange={(e) =>
                        updateSettings({ models: { ...settings.models, [role]: e.target.value as DmSettings["models"][RoleId] } })
                      }
                      className="min-h-9 w-full border px-2 py-1.5 text-sm"
                      style={{ background: "var(--dm-black)", color: "var(--dm-txt)", borderColor: "var(--dm-line)" }}
                    >
                      {MODEL_CHOICES.map((m) => (
                        <option key={m} value={m}>
                          {t.models[m]}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
                <p className="mt-2.5 text-sm" style={{ color: "var(--dm-dim)" }}>
                  {t.set_note}
                </p>
              </Popover>
            </div>
          </div>

          <div
            className="mt-3.5 max-w-[76ch] transition-[opacity,filter] duration-200"
            style={running ? { opacity: 0.42, filter: "saturate(.35)" } : undefined}
          >
            <p className="mb-1.5 text-sm tracking-[0.06em]" style={{ color: "var(--dm-txt)", fontFamily: en ? "Georgia, serif" : FONT_SERIF, fontStyle: en ? "italic" : undefined }}>
              {t.motto}
            </p>
            <p className="mb-1.5 text-sm italic leading-normal" style={{ color: "var(--dm-ink)", fontFamily: "Georgia, 'Times New Roman', serif" }}>
              {MOTTO_KJV}
            </p>
          </div>

          <form
            className="mt-5 grid gap-2.5 transition-[opacity,filter] duration-200"
            style={running ? { opacity: 0.42, filter: "saturate(.35)" } : undefined}
            onSubmit={(e) => {
              e.preventDefault();
              start(ctx);
            }}
          >
            <label htmlFor="dm-q" className="text-sm" style={{ color: "var(--dm-hi)" }}>
              {t.lbl_q}
            </label>
            <textarea
              id="dm-q"
              ref={qRef}
              rows={1}
              required
              maxLength={500}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={onQKey}
              placeholder={t.ph_q}
              className="min-h-[50px] w-full resize-none overflow-hidden rounded-none border px-3.5 py-3 text-base focus:outline-2 focus:outline-offset-2"
              style={{ borderColor: "var(--dm-hi)", background: "var(--dm-shade)", color: "var(--dm-txt)", outlineColor: "var(--dm-warn)" }}
            />
            <div>
              <button
                type="button"
                onClick={() => setBriefOpen((o) => !o)}
                aria-expanded={briefOpen}
                className="flex min-h-8 items-center gap-2 text-sm"
                style={{ color: "var(--dm-hi)" }}
              >
                <span className="w-[1em]" style={{ fontFamily: FONT_MONO }}>
                  {briefOpen ? "－" : "＋"}
                </span>
                {t.lbl_bf}
              </button>
              {briefOpen && (
                <textarea
                  ref={ctxRef}
                  rows={1}
                  maxLength={4000}
                  value={ctx}
                  onChange={(e) => setCtx(e.target.value)}
                  placeholder={t.ph_ctx}
                  aria-label={t.lbl_bf}
                  className="mt-2 min-h-[50px] w-full resize-none overflow-hidden rounded-none border px-3.5 py-3 text-base focus:outline-2 focus:outline-offset-2"
                  style={{ borderColor: "var(--dm-hi)", background: "var(--dm-shade)", color: "var(--dm-txt)", outlineColor: "var(--dm-warn)" }}
                />
              )}
            </div>
            <span id="dm-szl" className="text-sm" style={{ color: "var(--dm-hi)" }}>
              {t.lbl_scale}
            </span>
            <div role="radiogroup" aria-labelledby="dm-szl" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SIZE_IDS.map((s) => {
                const on = s === size;
                return (
                  <label key={s} className="block cursor-pointer">
                    <input type="radio" name="dm-size" value={s} checked={on} disabled={dm.busy} onChange={() => onSize(s)} className="peer absolute opacity-0" />
                    <span
                      className="block min-h-11 border px-3 py-2.5 peer-focus-visible:outline peer-focus-visible:outline-2"
                      style={{
                        borderColor: on ? "var(--dm-hi)" : "var(--dm-line)",
                        background: on ? "var(--dm-sel)" : "var(--dm-shade)",
                        boxShadow: on ? "inset 0 0 0 1px var(--dm-hi)" : undefined,
                        outlineColor: "var(--dm-warn)",
                      }}
                    >
                      <b className="block text-lg font-extrabold leading-tight" style={{ color: "var(--dm-hi)", fontFamily: FONT_SERIF }}>
                        {t.sizes[s]}
                      </b>
                      <small className="mt-0.5 block text-xs leading-snug" style={{ color: "var(--dm-dim)" }}>
                        {SIZE_DIMS[s].map((id) => t.dims[id][0]).join(" · ")}
                      </small>
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="submit"
                disabled={dm.busy}
                className="min-h-12 px-7 font-extrabold disabled:cursor-default disabled:opacity-45"
                style={{
                  background: "var(--dm-hi)",
                  color: "var(--dm-black)",
                  clipPath: CUT_CORNERS,
                  fontFamily: bigFont(en),
                  fontSize: en ? 14 : 18,
                  letterSpacing: en ? "0.08em" : undefined,
                }}
              >
                {t.btn_go}
              </button>
              <span className="text-sm" style={{ color: "var(--dm-dim)" }}>
                {dm.msg}
                {keyError && (
                  <>
                    {" "}
                    <button
                      type="button"
                      onClick={() => setPop("set")}
                      className="underline underline-offset-4"
                      style={{ color: "var(--dm-hi)" }}
                    >
                      {t.go_settings}
                    </button>
                  </>
                )}
              </span>
            </div>
          </form>
        </div>
      </section>

      <section className="px-[max(5vw,16px)] pb-[clamp(20px,3.5vw,48px)]">
        <div ref={figRef} className="mx-auto max-w-[1240px] scroll-mt-16">
          <Diagram
            layout={settings.layout}
            seats={dm.seats}
            core={dm.core}
            size={dm.runDims.length ? dm.shownSize : size}
            running={running}
            lockId={dm.lockId}
            t={t}
            en={en}
          />
          <Console lines={dm.lines} live={dm.live} tag={dm.tag} />
        </div>
      </section>

      {dm.decision && (
        <section className="scroll-mt-16 px-[max(5vw,16px)] pb-[clamp(20px,3.5vw,48px)]">
          <div className="mx-auto max-w-[1240px]">
            <VerdictPanel
              decision={dm.decision}
              res={dm.res}
              scribe={dm.scribe}
              seats={dm.seats}
              t={t}
              en={en}
              flashKey={dm.flashKey}
              onResubmit={onResubmit}
              onChip={onChip}
            />
          </div>
        </section>
      )}

      <section className="px-[max(5vw,16px)] pb-[clamp(20px,3.5vw,48px)]">
        <div className="mx-auto max-w-[1240px]">
          <button
            type="button"
            onClick={() => setDetOpen((o) => !o)}
            aria-expanded={detOpen}
            className="mb-3 flex min-h-11 items-center gap-3 text-xl font-extrabold"
            style={{ color: "var(--dm-hi)", fontFamily: FONT_SERIF }}
          >
            <span>{t.det_sum}</span>
            {reported > 0 && (
              <span className="text-[13px] font-normal" style={{ color: "var(--dm-dim)", fontFamily: "inherit" }}>
                {fmt(t.detn, reported)}
              </span>
            )}
          </button>
          {detOpen && <Seats seats={dm.seats} res={dm.res} errors={dm.errors} t={t} en={en} />}
        </div>
      </section>

      {dm.history.length > 0 && (
        <section className="px-[max(5vw,16px)] pb-[clamp(20px,3.5vw,48px)]">
          <div className="mx-auto max-w-[1240px]">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="m-0 text-[22px] font-extrabold" style={{ color: "var(--dm-hi)", fontFamily: FONT_SERIF }}>
                {t.hist_h}
              </h3>
              <button type="button" onClick={dm.clearHistory} disabled={dm.busy} className="text-xs underline underline-offset-4 disabled:opacity-45" style={{ color: "var(--dm-dim)" }}>
                {t.hist_clear}
              </button>
            </div>
            <ul className="mt-3 grid list-none gap-2 p-0">
              {dm.history.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    disabled={dm.busy}
                    onClick={() => {
                      setQ(e.q);
                      setCtx(e.ctx);
                      setBriefOpen(Boolean(e.ctx));
                      setSize(e.size);
                      dm.show(e);
                      mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="flex w-full justify-between gap-3 border px-3.5 py-2.5 text-left text-[15px] leading-snug"
                    style={{ background: "var(--dm-shade)", color: "var(--dm-ink)", borderColor: "var(--dm-line)" }}
                  >
                    <span className="min-w-0 break-words">{e.q}</span>
                    <span className="whitespace-nowrap" style={{ color: CORE_COLOR[e.kind] }}>
                      {t.out[e.kind]} · {t.sizes[e.size]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {dm.questions && <AskModal key={dm.questions.join("|")} questions={dm.questions} t={t} en={en} onDone={dm.answerQuestions} />}
    </main>
  );
}
