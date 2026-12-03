"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import type { RoleId } from "@/lib/decision-machine/types";
import type { LogLine } from "./useDeliberation";
import { elapsed } from "./useDeliberation";
import { FONT_MONO, HAZARD } from "./visual";

const SEGMENTS = 24;

/** 审议中的顶部红色警报条：阶段、24 格进度、百分秒计时 */
export function AlertBar({ title, stage, progress, startedAt }: { title: string; stage: string; progress: number; startedAt: number }) {
  const reduce = useReducedMotion();
  const [clock, setClock] = useState("00:00.00");

  useEffect(() => {
    const id = setInterval(() => setClock(elapsed(startedAt)), 43);
    return () => clearInterval(id);
  }, [startedAt]);

  const on = Math.round(Math.max(0, Math.min(1, progress)) * SEGMENTS);
  return (
    <div
      role="status"
      className="sticky top-0 z-30 flex flex-wrap items-center gap-3.5 border-b-2 px-[max(5vw,16px)] py-2 text-sm"
      style={{ background: "var(--dm-bg)", borderColor: "var(--dm-hi)", color: "var(--dm-hi)" }}
    >
      <motion.span
        className="h-2.5 w-2.5 rounded-full"
        style={{ background: "var(--dm-hi)", boxShadow: "0 0 10px var(--dm-hi)" }}
        animate={reduce ? undefined : { opacity: [1, 1, 0.25, 0.25] }}
        transition={{ duration: 0.8, repeat: Infinity, times: [0, 0.5, 0.5, 1], ease: "linear" }}
      />
      <b className="text-lg tracking-[0.1em]">{title}</b>
      <span style={{ fontFamily: FONT_MONO }}>UNIT 002</span>
      <span style={{ fontFamily: FONT_MONO }}>{stage}</span>
      <span className="hidden items-center gap-[3px] sm:inline-flex" aria-hidden>
        {Array.from({ length: SEGMENTS }, (_, i) => (
          <i
            key={i}
            className="h-2.5 w-1"
            style={i < on ? { background: "var(--dm-hi)", boxShadow: "0 0 4px var(--dm-hi)" } : { background: "var(--dm-off)" }}
          />
        ))}
      </span>
      <span className="ml-auto text-base" style={{ color: "var(--dm-txt)", fontFamily: FONT_MONO }}>
        T+{clock}
      </span>
    </div>
  );
}

/** 警示斜纹条；审议中滚动，否决时加速 */
export function HazardStripe({ running, alarm }: { running: boolean; alarm: boolean }) {
  const reduce = useReducedMotion();
  const moving = !reduce && (running || alarm);
  return (
    <motion.div
      className="h-3.5"
      style={{ background: HAZARD, backgroundSize: "39.6px 39.6px", opacity: running || alarm ? 1 : 0.7 }}
      animate={moving ? { backgroundPosition: ["0px 0px", "39.6px 0px"] } : undefined}
      transition={{ duration: alarm ? 0.35 : 0.7, repeat: Infinity, ease: "linear" }}
    />
  );
}

/** 审议中四周的红色暗角；否决时闪烁五次 */
export function Vignette({ running, alarm }: { running: boolean; alarm: boolean }) {
  const reduce = useReducedMotion();
  if (!running && !alarm) return null;
  const shadow = alarm ? "inset 0 0 200px var(--dm-vignette-alarm)" : "inset 0 0 140px var(--dm-vignette)";
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-20"
      style={{ boxShadow: shadow }}
      animate={reduce ? undefined : { opacity: [1, 0.35, 1] }}
      transition={alarm ? { duration: 0.5, repeat: 4, ease: "easeInOut" } : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

const LINE_COLOR: Record<NonNullable<LogLine["cls"]>, string> = {
  ok: "var(--dm-ok)",
  ng: "var(--dm-hi)",
  wn: "var(--dm-warn)",
  t: "var(--dm-dim)",
};

/** 审议日志 */
export function Console({ lines, live, tag }: { lines: LogLine[]; live: Partial<Record<RoleId, string>>; tag: Record<string, string> }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const liveEntries = Object.entries(live) as [RoleId, string][];

  useEffect(() => {
    const el = ref.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines, live]);

  if (!lines.length && !liveEntries.length) return null;
  return (
    <div
      ref={ref}
      aria-live="off"
      className="mx-auto mb-2 max-h-[118px] max-w-[900px] overflow-auto border border-l-[3px] px-3.5 py-2.5 text-xs leading-[1.65]"
      style={{
        fontFamily: FONT_MONO,
        background: "var(--dm-shade)",
        borderColor: "var(--dm-line)",
        borderLeftColor: "var(--dm-hi)",
        maskImage: "linear-gradient(to bottom,transparent,var(--dm-black) 38%)",
        WebkitMaskImage: "linear-gradient(to bottom,transparent,var(--dm-black) 38%)",
      }}
    >
      {lines.map((l) => (
        <div key={l.id} className="whitespace-pre-wrap break-words" style={{ color: "var(--dm-ink)" }}>
          <span style={{ color: "var(--dm-dim)" }}>[{l.ts}] </span>
          <span style={l.cls ? { color: LINE_COLOR[l.cls] } : undefined}>{l.text}</span>
        </div>
      ))}
      {liveEntries.map(([role, text]) => (
        <div key={role} className="whitespace-pre-wrap" style={{ color: "var(--dm-txt)", opacity: 0.75 }}>
          {tag[role]}▸ {text}
          <motion.span
            className="ml-0.5"
            animate={reduce ? undefined : { opacity: [1, 1, 0, 0] }}
            transition={{ duration: 0.7, repeat: Infinity, times: [0, 0.5, 0.5, 1], ease: "linear" }}
          >
            █
          </motion.span>
        </div>
      ))}
    </div>
  );
}
