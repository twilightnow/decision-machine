"use client";

import { motion, useReducedMotion } from "framer-motion";
import { DIM_IDS } from "@/lib/decision-machine/engine";
import { fmt, type DmStrings, type SeatState } from "@/lib/decision-machine/i18n";
import type { DimId, DimResult, DimResults } from "@/lib/decision-machine/types";
import {
  bigFont,
  BUSY_STRIPES,
  CUT_CORNERS_IN,
  CUT_CORNERS_LG,
  FONT_MONO,
  FONT_SERIF,
  HOLD_STRIPES,
  SEAT_COLOR,
} from "./visual";

type SeatsProps = {
  seats: Record<DimId, SeatState>;
  res: DimResults;
  errors: Partial<Record<DimId, string>>;
  t: DmStrings;
  en: boolean;
};

function List({ items }: { items: string[] | undefined }) {
  if (!items?.length) return null;
  return (
    <ul className="mb-2 list-disc pl-5">
      {items.map((x, i) => (
        <li key={i} className="my-1 text-sm" style={{ color: "var(--dm-txt)" }}>
          {x}
        </li>
      ))}
    </ul>
  );
}

function Tag({ children }: { children: string }) {
  return (
    <div className="mb-1 mt-2.5 text-xs" style={{ color: "var(--c)", fontFamily: FONT_MONO }}>
      {children}
    </div>
  );
}

function Kv({ rows }: { rows: [string, string | undefined][] }) {
  const shown = rows.filter((r): r is [string, string] => Boolean(r[1]));
  if (!shown.length) return null;
  return (
    <dl className="my-2 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2.5 gap-y-1 text-sm">
      {shown.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="whitespace-nowrap" style={{ color: "var(--dm-dim)" }}>
            {k}
          </dt>
          <dd className="m-0" style={{ color: "var(--dm-txt)" }}>
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function optName(id: string, res: DimResults, t: DmStrings, fallback?: string) {
  const op = res.options?.detail.options?.find((o) => o.id === id);
  return op?.name || fallback || t.defname[id] || id;
}

function Detail({ id, r, res, t }: { id: DimId; r: DimResult; res: DimResults; t: DmStrings }) {
  const d = r.detail;
  const lbl = (v: string | undefined) => (v ? t.L[v] || v : undefined);
  if (id === "tolerance") {
    return (
      <Kv
        rows={[
          [t.k_ruin, lbl(d.ruin_risk)],
          [t.k_rev, lbl(d.reversibility)],
          [t.k_cost, lbl(d.cost_level)],
          [t.k_worst, d.worst_case],
          [t.k_safe, d.max_safe_scale],
        ]}
      />
    );
  }
  if (id === "objective") {
    return (
      <>
        <Kv rows={[[t.k_obj, d.objective]]} />
        {d.constraints?.length ? <Tag>{t.t_cons}</Tag> : null}
        <List items={d.constraints} />
        {d.demoted?.length ? <Tag>{t.t_dem}</Tag> : null}
        <List items={d.demoted} />
      </>
    );
  }
  if (id === "options") {
    return (
      <>
        {(d.options ?? []).map((o) => (
          <div
            key={o.id}
            className="my-1.5 border-l-[3px] py-1 pl-2.5 text-sm"
            style={{ borderColor: "var(--dm-line)", color: "var(--dm-txt)", opacity: o.feasible === false ? 0.55 : 1 }}
          >
            <span className="text-xs" style={{ color: "var(--dm-dim)", fontFamily: FONT_MONO }}>
              {o.id}
            </span>{" "}
            <b style={{ color: "var(--dm-hi)" }}>{o.name}</b>
            <div className="text-[13px]" style={{ color: "var(--dm-ink)" }}>
              {o.description}
            </div>
            {o.feasible === false && (
              <div className="text-xs" style={{ color: "var(--dm-dim)", fontFamily: FONT_MONO }}>
                {t.infeasible}
                {o.violated_constraint}
              </div>
            )}
          </div>
        ))}
      </>
    );
  }
  const ev = [...(d.evaluations ?? [])].sort((a, b) => a.net_rank - b.net_rank);
  return (
    <>
      {ev.map((e) => {
        const best = e.option_id === d.best;
        return (
          <div
            key={e.option_id}
            className="my-1.5 border-l-[3px] py-1 pl-2.5 text-sm"
            style={{ borderColor: best ? "var(--dm-ok)" : "var(--dm-line)", color: "var(--dm-txt)" }}
          >
            <span className="text-xs" style={{ color: "var(--dm-dim)", fontFamily: FONT_MONO }}>
              #{e.net_rank} {e.option_id}
              {best ? " · BEST" : ""}
            </span>{" "}
            <b style={{ color: "var(--dm-hi)" }}>{optName(e.option_id, res, t, e.option_name)}</b>
            {[
              [t.k_prob, e.probability],
              [t.k_pay, e.payoff],
              [t.k_c, e.total_cost],
              [t.k_opp, e.opportunity_cost],
            ].map(([k, v]) => (
              <div key={k} className="text-[13px]" style={{ color: "var(--dm-ink)" }}>
                {k}
                {v}
              </div>
            ))}
            <div className="text-xs" style={{ color: "var(--dm-dim)", fontFamily: FONT_MONO }}>
              {e.downside === "bounded" ? t.down_b : t.down_u} / {e.upside === "high" ? t.up_h : t.up_c}
            </div>
          </div>
        );
      })}
      {d.proposal_vs_best && (
        <>
          <Tag>VS BEST</Tag>
          <div className="text-sm" style={{ color: "var(--dm-txt)" }}>
            {d.proposal_vs_best}
          </div>
        </>
      )}
    </>
  );
}

function VoteBox({ state, label, en }: { state: SeatState; label: string; en: boolean }) {
  const reduce = useReducedMotion();
  const base = "mb-3 grid h-[66px] place-items-center";
  if (state === "busy") {
    return (
      <motion.div
        className={base}
        style={{ background: BUSY_STRIPES, backgroundSize: "34px 34px" }}
        animate={reduce ? undefined : { backgroundPosition: ["0px 0px", "34px 0px"] }}
        transition={{ duration: 0.8, repeat: Infinity, ease: "linear" }}
      >
        <span className="px-2.5 py-1 text-[22px] font-extrabold" style={{ background: "var(--dm-black)", color: "var(--dm-hi)", fontFamily: bigFont(en) }}>
          {label}
        </span>
      </motion.div>
    );
  }
  if (state === "idle" || state === "skip" || state === "abort" || state === "err") {
    return (
      <div className={`${base} border border-dashed text-xl`} style={{ borderColor: "var(--dm-line)", color: "var(--dm-dim)" }}>
        {label}
      </div>
    );
  }
  const hold = state === "hold";
  return (
    <motion.div
      key={state}
      className={`${base} font-extrabold`}
      initial={reduce ? false : { opacity: 0 }}
      animate={{ opacity: [0, 1, 0.2, 1] }}
      transition={{ duration: 0.3, times: [0, 0.33, 0.66, 1], ease: "linear" }}
      style={{
        fontFamily: bigFont(en),
        fontSize: en ? 24 : 38,
        letterSpacing: en ? "0.06em" : "0.15em",
        color: hold ? "var(--dm-warn)" : "var(--dm-black)",
        background: hold ? HOLD_STRIPES : "var(--c)",
        border: hold ? "2px solid var(--dm-warn)" : undefined,
      }}
    >
      {label}
    </motion.div>
  );
}

export default function Seats({ seats, res, errors, t, en }: SeatsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {DIM_IDS.map((id, i) => {
        const state = seats[id];
        const r = res[id];
        const off = state === "skip" || state === "abort";
        const color = state === "err" ? "var(--dm-ng)" : off ? "var(--dm-off)" : r || state === "busy" ? SEAT_COLOR[state] : "var(--dm-hi)";
        const label =
          state === "skip" ? t.skipped : state === "err" ? t.lost : state === "busy" ? t.busyword : t.txt[state];
        return (
          <article
            key={id}
            id={`dm-seat-${id}`}
            className="scroll-mt-20 p-[2px]"
            style={{ ["--c" as string]: color, background: "var(--c)", clipPath: CUT_CORNERS_LG }}
          >
            <div className="h-full px-4 pb-[18px] pt-4 sm:min-h-[280px]" style={{ background: "var(--dm-panel)", clipPath: CUT_CORNERS_IN }}>
              <div className="flex items-baseline justify-between gap-2 border-b pb-1.5" style={{ borderColor: "var(--dm-line)" }}>
                <h2 className="m-0 text-[28px] font-extrabold leading-tight" style={{ color: off ? "var(--dm-dim)" : "var(--c)", fontFamily: FONT_SERIF }}>
                  {t.dims[id][0]}
                </h2>
                <span className="text-xs" style={{ color: "var(--dm-dim)", fontFamily: FONT_MONO }}>
                  AXIS-0{i + 1}
                </span>
              </div>
              <p className="mb-3 mt-2 text-[13px]" style={{ color: "var(--dm-dim)" }}>
                {t.dims[id][1]}
              </p>
              <VoteBox state={state} label={label} en={en} />
              {state === "abort" && (
                <p className="text-sm" style={{ color: "var(--dm-dim)" }}>
                  {t.aborted}
                </p>
              )}
              {state === "err" && errors[id] && (
                <p className="text-sm" style={{ color: "var(--dm-dim)" }}>
                  {errors[id]}
                </p>
              )}
              {r && state !== "busy" && (
                <>
                  <p className="mb-2 font-bold" style={{ color: "var(--dm-txt)" }}>
                    {r.summary}
                  </p>
                  <List items={r.findings} />
                  <Detail id={id} r={r} res={res} t={t} />
                  {r.conditions.length > 0 && <Tag>{t.t_cond}</Tag>}
                  <List items={r.conditions} />
                  {r.questions.length > 0 && <Tag>{t.t_unk}</Tag>}
                  <List items={r.questions} />
                  {r.assumptions.length > 0 && (
                    <details className="mt-2 text-[13px]">
                      <summary className="cursor-pointer" style={{ color: "var(--dm-dim)" }}>
                        {fmt(t.assume, r.assumptions.length)}
                      </summary>
                      <List items={r.assumptions} />
                    </details>
                  )}
                </>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
