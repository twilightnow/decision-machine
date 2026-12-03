"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadActiveAiKey } from "@/lib/aiKeys";
import { decide, DIM_IDS, effectiveRun, SIZE_DIMS, SIZE_STAGES } from "@/lib/decision-machine/engine";
import { fmt, type CoreState, type DmStrings, type SeatState } from "@/lib/decision-machine/i18n";
import {
  clearHistory as clearStoredHistory,
  loadHistory,
  saveHistoryEntry,
  type DmHistoryEntry,
  type DmSettings,
} from "@/lib/decision-machine/storage";
import type {
  Decision,
  DimId,
  DimResult,
  DimResults,
  IntakeFacts,
  RoleId,
  ScribeResult,
  Size,
} from "@/lib/decision-machine/types";
import type { Lang } from "@/lib/i18n";

export type LogLine = { id: number; ts: string; text: string; cls?: "ok" | "ng" | "wn" | "t" };

export type ApiErrorCode = "no_api_key" | "invalid_api_key" | "rate" | "format" | "generic";

class DeliberateError extends Error {
  code: ApiErrorCode;
  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

const TAG: Record<RoleId | "system", string> = {
  system: "SYSTEM  ",
  intake: "INTAKE  ",
  tolerance: "AXIS-01 ",
  objective: "AXIS-02 ",
  options: "AXIS-03 ",
  net_value: "AXIS-04 ",
  scribe: "SCRIBE  ",
};

const idleSeats = (): Record<DimId, SeatState> => ({ tolerance: "idle", objective: "idle", options: "idle", net_value: "idle" });

export function seatsFor(size: Size): Record<DimId, SeatState> {
  const run = SIZE_DIMS[size];
  const out = idleSeats();
  for (const id of DIM_IDS) out[id] = run.includes(id) ? "idle" : "skip";
  return out;
}

/** 净值否决且最优项为替代方案时，格子显示「改案」 */
export function seatStateOf(r: DimResult): SeatState {
  const best = r.detail.best;
  if (r.dimension === "net_value" && r.verdict === "veto" && best && best !== "o1" && best !== "o2") return "alt";
  return r.verdict;
}

export function elapsed(t0: number): string {
  const t = (performance.now() - t0) / 1000;
  const m = Math.floor(t / 60);
  return `${String(m).padStart(2, "0")}:${(t % 60).toFixed(2).padStart(5, "0")}`;
}

function optName(id: string, res: DimResults, t: DmStrings): string {
  const op = res.options?.detail.options?.find((o) => o.id === id);
  const ev = res.net_value?.detail.evaluations?.find((e) => e.option_id === id);
  return op?.name || ev?.option_name || t.defname[id] || id;
}

/** 把程序裁定的动作代码渲染成当前语言 */
export function actionText(c: Decision, res: DimResults, t: DmStrings): string {
  if (!c.act) return "";
  if (c.act === "bad") return fmt(t.act.bad, (c.by ?? []).map((id) => t.dims[id][0]).join(t.sep));
  if (c.act === "alt") return fmt(t.act.alt, c.pick ? c.pick.name || optName(c.pick.id, res, t) : "");
  return t.act[c.act];
}

function decisionPayload(c: Decision, res: DimResults, t: DmStrings): string {
  return JSON.stringify({
    kind: c.kind,
    label: t.out[c.kind],
    action: actionText(c, res, t),
    note: c.note ? t.note[c.note] : "",
    selected: c.pick ? { id: c.pick.id, name: c.pick.name || optName(c.pick.id, res, t), description: c.pick.desc } : null,
    conditions: c.conds.map((x) => (x.safe ? t.safe_pre + x.t : x.t)),
    blocked_by: (c.by ?? []).map((id) => t.dims[id][0]),
    holds: c.holds.map((h) => `${t.dims[h.dim][0]}：${h.badFields ? fmt(t.bad_fields, h.badFields.join(", ")) : h.lines.join(t.list_sep)}`),
  });
}

type CallVars = { proposal: string; briefing: string; facts?: string; prior?: string; decision?: string };

async function callRole<T>(role: RoleId, size: Size, lang: Lang, settings: DmSettings, vars: CallVars, t: DmStrings): Promise<{ data: T; model: string | null }> {
  const active = loadActiveAiKey();
  if (!active) throw new DeliberateError("no_api_key", t.e_key);
  const response = await fetch("/api/decision-machine/deliberate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      role,
      size,
      lang,
      ...vars,
      modelChoice: settings.models[role] ?? "auto",
      apiKey: active.apiKey,
      provider: active.provider,
      model: active.model,
    }),
  });
  if (!response.ok) {
    if (response.status === 402) throw new DeliberateError("no_api_key", t.e_key);
    if (response.status === 401) throw new DeliberateError("invalid_api_key", t.e_badkey);
    if (response.status === 429) throw new DeliberateError("rate", t.e_rate);
    if (response.status === 422) throw new DeliberateError("format", t.e_fmt);
    const body = (await response.json().catch(() => ({}))) as { error?: string };
    throw new DeliberateError("generic", body.error || t.e_gen);
  }
  return (await response.json()) as { data: T; model: string | null };
}

const errMessage = (e: unknown, t: DmStrings) => (e instanceof Error && e.message ? e.message : t.e_gen);

export type Deliberation = ReturnType<typeof useDeliberation>;

export function useDeliberation({ t, lang, settings }: { t: DmStrings; lang: Lang; settings: DmSettings }) {
  const [busy, setBusy] = useState(false);
  const [seats, setSeats] = useState<Record<DimId, SeatState>>(() => seatsFor("medium"));
  const [core, setCore] = useState<CoreState>("idle");
  const [res, setRes] = useState<DimResults>({});
  const [errors, setErrors] = useState<Partial<Record<DimId, string>>>({});
  const [runDims, setRunDims] = useState<DimId[]>([]);
  const [shownSize, setShownSize] = useState<Size>("medium");
  const [decision, setDecision] = useState<Decision | null>(null);
  const [scribe, setScribe] = useState<ScribeResult | null>(null);
  const [lines, setLines] = useState<LogLine[]>([]);
  const [live, setLive] = useState<Partial<Record<RoleId, string>>>({});
  const [stage, setStage] = useState("INTAKE");
  const [progress, setProgress] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [errorCode, setErrorCode] = useState<ApiErrorCode | null>(null);
  const [questions, setQuestions] = useState<string[] | null>(null);
  const [alarm, setAlarm] = useState(false);
  const [flashKey, setFlashKey] = useState(0);
  const [lockId, setLockId] = useState<DimId | null>(null);
  const [history, setHistory] = useState<DmHistoryEntry[]>([]);

  const busyRef = useRef(false);
  const t0Ref = useRef(0);
  const lineId = useRef(0);
  const answerRef = useRef<((answers: string[]) => void) | null>(null);
  const alarmTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setHistory(loadHistory());
    return () => {
      if (alarmTimer.current) clearTimeout(alarmTimer.current);
    };
  }, []);

  const log = useCallback((text: string, cls?: LogLine["cls"]) => {
    const line = { id: ++lineId.current, ts: elapsed(t0Ref.current), text, cls };
    setLines((prev) => [...prev, line]);
  }, []);

  const setSeat = useCallback((id: DimId, state: SeatState) => {
    setSeats((prev) => ({ ...prev, [id]: state }));
  }, []);

  /** 待机时按规模标出略过的维度 */
  const resetForSize = useCallback((size: Size) => {
    if (busyRef.current) return;
    setSeats(seatsFor(size));
    setCore("idle");
    setDecision(null);
    setScribe(null);
    setRes({});
    setErrors({});
    setRunDims([]);
    setShownSize(size);
  }, []);

  const answerQuestions = useCallback((answers: string[]) => {
    setQuestions(null);
    answerRef.current?.(answers);
    answerRef.current = null;
  }, []);

  const show = useCallback((entry: DmHistoryEntry) => {
    if (busyRef.current) return;
    const next = idleSeats();
    for (const id of DIM_IDS) {
      const r = entry.res[id];
      next[id] = !entry.run.includes(id) ? "skip" : r ? seatStateOf(r) : "abort";
    }
    const c = decide(entry.res, effectiveRun(entry.res, entry.run), entry.size);
    setLockId(null);
    setSeats(next);
    setRes(entry.res);
    setErrors({});
    setRunDims(entry.run);
    setShownSize(entry.size);
    setDecision(c);
    setCore(c.kind);
    setScribe(entry.scribe);
    setLines([]);
    setMsg("");
    setErrorCode(null);
  }, []);

  const clearHistory = useCallback(() => {
    clearStoredHistory();
    setHistory([]);
  }, []);

  /**
   * 运行一次审议。返回补充问询后最终使用的情报（用于回填输入框）。
   */
  const deliberate = useCallback(
    async (q: string, ctxIn: string, size: Size, onBriefing: (ctx: string) => void) => {
      if (busyRef.current) return;
      if (!q) {
        setMsg(t.m_noq);
        return;
      }
      if (!loadActiveAiKey()) {
        setMsg(t.e_key);
        setErrorCode("no_api_key");
        return;
      }
      let ctx = ctxIn;
      const run = SIZE_DIMS[size];
      const plan = SIZE_STAGES[size];
      busyRef.current = true;
      setBusy(true);
      setErrorCode(null);
      setSeats(seatsFor(size));
      setCore("busy");
      setDecision(null);
      setScribe(null);
      setRes({});
      setErrors({});
      setRunDims(run);
      setShownSize(size);
      setLines([]);
      setLive({});
      setLockId(null);
      setProgress(0);
      setAlarm(false);
      t0Ref.current = performance.now();
      setStartedAt(t0Ref.current);
      log(`${TAG.system}▸ ${fmt(t.l_accept, t.sizes[size], run.length, plan.length)}`, "wn");

      const end = (m = "") => {
        setLive({});
        setStartedAt(null);
        setMsg(m);
        busyRef.current = false;
        setBusy(false);
      };

      const call = async <T,>(role: RoleId, vars: CallVars): Promise<T> => {
        setLive((prev) => ({ ...prev, [role]: "…" }));
        try {
          const { data, model } = await callRole<T>(role, size, lang, settings, vars, t);
          if ((settings.models[role] ?? "auto") !== "auto" && model) log(`${TAG[role]}▸ ${t.l_model}${model}`, "t");
          return data;
        } finally {
          setLive((prev) => {
            const next = { ...prev };
            delete next[role];
            return next;
          });
        }
      };

      const intake = async (): Promise<IntakeFacts> => {
        log(`${TAG.intake}▸ ${t.l_istart}`);
        const r = await call<IntakeFacts>("intake", { proposal: q, briefing: ctx });
        log(`${TAG.intake}▸ ${fmt(t.l_idone, r.facts.length, r.gaps.length, r.questions.length)}`, "ok");
        return r;
      };

      let facts: IntakeFacts;
      try {
        setStage("INTAKE");
        setMsg(t.m_intake);
        facts = await intake();
        if (size === "small") facts.questions = [];
        if (facts.questions.length) {
          setStage("AWAITING INPUT");
          setMsg(t.m_wait);
          log(`${TAG.system}▸ ${t.l_wait}`, "wn");
          const pending = new Promise<string[]>((resolve) => {
            answerRef.current = resolve;
          });
          setQuestions(facts.questions);
          const answers = await pending;
          if (answers.length) {
            ctx = `${ctx}\n${t.sup_tag}\n${answers.join("\n")}`.trim();
            onBriefing(ctx);
            log(`${TAG.system}▸ ${fmt(t.l_got, answers.length)}`);
            setMsg(t.m_re);
            facts = await intake();
          } else {
            log(`${TAG.system}▸ ${t.l_skip}`);
          }
        }
      } catch (e) {
        if (e instanceof DeliberateError) setErrorCode(e.code);
        setCore("err");
        log(`${TAG.intake}▸ ${t.l_fail}${errMessage(e, t)}`, "ng");
        end(t.m_ifail + errMessage(e, t));
        return;
      }

      setProgress(0.12);
      const factsJ = JSON.stringify(facts);
      const results: DimResults = {};
      const ran: DimId[] = [];
      let stop = false;
      const priorNow = () => JSON.stringify(DIM_IDS.map((id) => results[id]).filter(Boolean));

      for (const [si, group] of plan.entries()) {
        if (stop) {
          for (const id of group) {
            setSeat(id, "abort");
            log(`${TAG[id]}▸ ${t.l_abort}`, "t");
          }
          continue;
        }
        const names = group.map((id) => t.dims[id][0]);
        setStage(`STAGE ${si + 1}/${plan.length} · ${names.join(" ∥ ")}`);
        setMsg(fmt(t.m_stage, si + 1, plan.length, names.join(t.sep), group.length > 1 ? t.par : ""));
        const prior = priorNow();
        await Promise.all(
          group.map(async (id) => {
            setSeat(id, "busy");
            log(`${TAG[id]}▸ ${fmt(t.l_start, t.dims[id][0])}`);
            try {
              const r = await call<DimResult>(id, { proposal: q, briefing: ctx, facts: factsJ, prior });
              results[id] = r;
              ran.push(id);
              setRes({ ...results });
              const state = seatStateOf(r);
              setSeat(id, state);
              setLockId(id);
              if (r.warn.length) log(`${TAG[id]}▸ ${fmt(t.l_warn, r.warn.join(", "))}`, "wn");
              log(`${TAG[id]}▸ ${t.txt[state]} · ${r.summary}`, state === "pass" ? "ok" : state === "veto" ? "ng" : "wn");
              if (id === "tolerance" && r.verdict === "veto") {
                stop = true;
                log(`${TAG.system}▸ ${t.l_veto}`, "ng");
              }
            } catch (e) {
              if (e instanceof DeliberateError && e.code !== "format") setErrorCode(e.code);
              setSeat(id, "err");
              setErrors((prev) => ({ ...prev, [id]: errMessage(e, t) }));
              stop = true;
              ran.push(id);
              log(`${TAG[id]}▸ ${t.l_lost}${errMessage(e, t)}`, "ng");
            }
          }),
        );
        setProgress(0.12 + (0.76 * (si + 1)) / plan.length);
      }

      const c = decide(results, stop && results.tolerance?.verdict === "veto" ? ran : run, size);
      let sc: ScribeResult | null = null;
      if (c.kind !== "err") {
        log(`${TAG.system}▸ ${fmt(t.l_rule, t.out[c.kind], actionText(c, results, t))}`, c.kind === "go" ? "ok" : c.kind === "no" ? "ng" : "wn");
        setStage("SCRIBE");
        setMsg(t.m_scribe);
        try {
          sc = await call<ScribeResult | null>("scribe", {
            proposal: q,
            briefing: ctx,
            decision: decisionPayload(c, results, t),
            facts: factsJ,
            prior: priorNow(),
          });
          log(`${TAG.scribe}▸ ${t.l_sok}`, "ok");
        } catch {
          sc = null;
          log(`${TAG.scribe}▸ ${t.l_sng}`, "wn");
        }
      }

      setProgress(1);
      setDecision(c);
      setCore(c.kind);
      setScribe(sc);
      if (c.kind !== "err") {
        setHistory(
          saveHistoryEntry({
            id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
            at: Date.now(),
            q,
            ctx,
            size,
            run,
            res: results,
            kind: c.kind,
            facts,
            scribe: sc,
          }),
        );
      }
      log(`${TAG.system}▸ ${fmt(t.l_end, elapsed(t0Ref.current))}`, "wn");
      end();
      setFlashKey((k) => k + 1);
      if (c.kind === "no") {
        setAlarm(true);
        if (alarmTimer.current) clearTimeout(alarmTimer.current);
        alarmTimer.current = setTimeout(() => setAlarm(false), 2600);
      }
    },
    [lang, log, setSeat, settings, t],
  );

  return {
    busy,
    seats,
    core,
    res,
    errors,
    runDims,
    shownSize,
    decision,
    scribe,
    lines,
    live,
    stage,
    progress,
    startedAt,
    msg,
    setMsg,
    errorCode,
    questions,
    answerQuestions,
    alarm,
    flashKey,
    lockId,
    history,
    show,
    clearHistory,
    resetForSize,
    deliberate,
    tag: TAG,
  };
}
