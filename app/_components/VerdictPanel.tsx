"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { DIM_IDS } from "@/lib/decision-machine/engine";
import { fmt, type DmStrings, type SeatState } from "@/lib/decision-machine/i18n";
import type { Decision, DimId, DimResults, ScribeResult } from "@/lib/decision-machine/types";
import { actionText } from "./useDeliberation";
import { bigFont, CORE_COLOR, CUT_CORNERS, FONT_MONO, FONT_SERIF, KIND_EN, SEAT_COLOR } from "./visual";

type VerdictPanelProps = {
  decision: Decision;
  res: DimResults;
  scribe: ScribeResult | null;
  seats: Record<DimId, SeatState>;
  t: DmStrings;
  en: boolean;
  flashKey: number;
  onResubmit: (supplement: string) => void;
  onChip: (id: DimId) => void;
};

function Sec({ children }: { children: string }) {
  return (
    <p className="mt-[22px] text-[13px]" style={{ color: "var(--dm-hi)", fontFamily: FONT_MONO }}>
      {children}
    </p>
  );
}

function BigWord({ decision, t, en }: { decision: Decision; t: DmStrings; en: boolean }) {
  const k = decision.kind;
  const col = CORE_COLOR[k];
  const style =
    k === "wait"
      ? { color: col, border: `3px solid ${col}` }
      : k === "no"
        ? { background: col, color: "var(--dm-ng-ink)" }
        : { background: col, color: "var(--dm-black)" };
  return (
    <span
      className="inline-block px-[18px] py-1.5 font-extrabold leading-none"
      style={{
        ...style,
        fontFamily: bigFont(en),
        fontSize: en ? "clamp(36px,6vw,64px)" : "clamp(48px,9vw,96px)",
        transform: "scaleY(1.15)",
      }}
    >
      {t.out[k]}
    </span>
  );
}

export default function VerdictPanel({ decision: c, res, scribe: sc, seats, t, en, flashKey, onResubmit, onChip }: VerdictPanelProps) {
  const reduce = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [sup, setSup] = useState("");
  const [supMsg, setSupMsg] = useState("");
  const act = actionText(c, res, t);
  const note = c.note ? t.note[c.note] : "";

  const copy = () => {
    if (!sc?.next_step) return;
    navigator.clipboard
      .writeText(sc.next_step)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  };

  const conds = c.conds.length ? (
    <ul className="mt-2.5 grid max-w-[860px] list-none gap-2.5 p-0">
      {c.conds.map((x, i) => (
        <li key={i} className="flex items-start gap-3 border-l-4 px-3.5 py-3" style={{ borderColor: "var(--dm-hi)", background: "var(--dm-deep)", color: "var(--dm-txt)" }}>
          <input type="checkbox" id={`dm-c${i}`} className="accent-checkbox mt-[3px] h-5 w-5 flex-none" style={{ ["--accent-checkbox-color" as string]: "var(--dm-ok)" }} />
          <label htmlFor={`dm-c${i}`}>
            <span className="text-xs" style={{ color: "var(--dm-dim)", fontFamily: FONT_MONO }}>
              {x.src.map((id) => t.dims[id][0]).join(" · ")}
            </span>
            <br />
            {x.safe ? t.safe_pre + x.t : x.t}
          </label>
        </li>
      ))}
    </ul>
  ) : null;

  if (c.kind === "err") {
    return (
      <div className="border-2 p-[clamp(16px,3vw,32px)]" style={{ borderColor: "var(--dm-hi)", background: "var(--dm-shade)" }}>
        <p className="text-sm" style={{ color: "var(--dm-dim)" }}>
          {t.v_err}
        </p>
      </div>
    );
  }

  return (
    <div className="relative border-2 p-[clamp(16px,3vw,32px)]" style={{ borderColor: "var(--dm-hi)", background: "var(--dm-shade)" }}>
      {!reduce && (
        <motion.div
          key={flashKey}
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: "var(--dm-hi)" }}
          initial={{ opacity: 0.33 }}
          animate={{ opacity: [0.33, 0, 0] }}
          transition={{ duration: 0.45, times: [0, 0.5, 1], ease: "linear" }}
        />
      )}
      <div className="grid items-start gap-6 md:grid-cols-[minmax(220px,32%)_minmax(0,1fr)]">
        <div>
          <BigWord decision={c} t={t} en={en} />
          <span className="mt-3.5 block text-xs tracking-[0.1em]" style={{ color: "var(--dm-dim)", fontFamily: FONT_MONO }}>
            VERDICT // {KIND_EN[c.kind]}
            {c.defer ? " · DEFER" : ""} · SCALE: {c.size.toUpperCase()}
          </span>
        </div>
        <div>
          {sc?.next_step && (
            <div className="relative mb-3.5 border px-4 py-3.5" style={{ borderColor: "var(--dm-hi)", background: "var(--dm-deep)" }}>
              <span className="text-[11px] tracking-[0.12em]" style={{ color: "var(--dm-hi)", fontFamily: FONT_MONO }}>
                {t.c_next}
              </span>
              <p className="mt-2.5 text-[17px] font-semibold leading-snug md:mr-[84px] md:mt-1.5 md:text-[19px]" style={{ color: "var(--dm-txt)" }}>
                {sc.next_step}
              </p>
              <button
                type="button"
                onClick={copy}
                className="mt-2.5 min-h-9 border px-3 text-xs md:absolute md:right-2.5 md:top-2.5 md:mt-0"
                style={{ borderColor: "var(--dm-hi)", color: "var(--dm-hi)", fontFamily: FONT_MONO }}
              >
                {copied ? t.copied : t.copy}
              </button>
            </div>
          )}
          <p className="mb-2 font-extrabold leading-tight" style={{ color: "var(--dm-txt)", fontFamily: bigFont(en), fontSize: en ? "clamp(18px,2.4vw,24px)" : "clamp(24px,3.4vw,34px)", textWrap: "balance" }}>
            {sc?.headline || act}
          </p>
          {(sc?.reason || note) && (
            <p className="mb-2.5 max-w-[64ch] text-base" style={{ color: "var(--dm-txt)" }}>
              {sc?.reason || note}
            </p>
          )}
          {sc?.headline && (
            <p className="m-0 max-w-[62ch] text-[15px]" style={{ color: "var(--dm-ink)" }}>
              {t.ruled}
              {act}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-1.5">
            {DIM_IDS.map((id, i) => (
              <button
                key={id}
                type="button"
                onClick={() => onChip(id)}
                className="inline-flex min-h-8 items-center gap-2 border px-3 text-xs"
                style={{ borderColor: "var(--dm-line)", background: "var(--dm-shade)", color: "var(--dm-txt)", fontFamily: FONT_MONO }}
              >
                {String(i + 1).padStart(2, "0")} {t.dims[id][0]}
                <i className="h-2 w-2 rounded-full" style={{ background: SEAT_COLOR[seats[id]] }} />
              </button>
            ))}
          </div>
        </div>
      </div>

      {sc?.watch.length ? (
        <>
          <Sec>{t.h_watch}</Sec>
          <ul className="mt-2.5 pl-5 text-sm" style={{ color: "var(--dm-ink)" }}>
            {sc.watch.map((x, i) => (
              <li key={i} className="list-disc">
                {x}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {c.pick && (
        <>
          <Sec>{c.defer ? t.h_defer : t.h_sel}</Sec>
          <div className="mt-2.5 max-w-[860px] border-2 px-[18px] py-3.5" style={{ borderColor: "var(--dm-warn)", background: "var(--dm-warn-deep)", color: "var(--dm-txt)" }}>
            <div className="text-xs" style={{ color: "var(--dm-dim)", fontFamily: FONT_MONO }}>
              {c.pick.id}
            </div>
            <b className="mb-1.5 mt-0.5 block text-[26px] leading-tight" style={{ color: "var(--dm-warn)", fontFamily: FONT_SERIF }}>
              {c.pick.name || t.defname[c.pick.id] || c.pick.id}
            </b>
            {c.pick.desc && <p className="my-1">{c.pick.desc}</p>}
            {c.pick.payoff && (
              <p className="my-1 text-sm" style={{ color: "var(--dm-ink)" }}>
                {t.k_pay}
                {c.pick.payoff}
              </p>
            )}
            {c.pick.cost && c.pick.cost !== "—" && (
              <p className="my-1 text-sm" style={{ color: "var(--dm-ink)" }}>
                {t.k_c}
                {c.pick.cost}
              </p>
            )}
          </div>
        </>
      )}

      {conds && (c.kind === "go" || c.kind === "trial") && (
        <>
          <Sec>{t.h_cond}</Sec>
          {conds}
        </>
      )}
      {conds && (c.kind === "alt" || c.kind === "wait") && (
        <details className="mt-5">
          <summary className="flex min-h-11 cursor-pointer items-center text-sm" style={{ color: "var(--dm-dim)" }}>
            {fmt(t.fold, c.conds.length)}
          </summary>
          {conds}
        </details>
      )}

      {c.kind === "wait" && (
        <>
          {c.holds.length > 0 && (
            <>
              <Sec>{t.h_block}</Sec>
              <ul className="mt-2.5 grid max-w-[860px] list-none gap-2.5 p-0">
                {c.holds.map((h, i) => (
                  <li key={i} className="border-l-4 px-3.5 py-3" style={{ borderColor: "var(--dm-hi)", background: "var(--dm-deep)", color: "var(--dm-txt)" }}>
                    <span className="text-xs" style={{ color: "var(--dm-dim)", fontFamily: FONT_MONO }}>
                      {t.dims[h.dim][0]}
                    </span>
                    <br />
                    {h.badFields ? fmt(t.bad_fields, h.badFields.join(", ")) : h.lines.join(t.list_sep)}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-3 grid max-w-[860px] gap-1.5">
            <label htmlFor="dm-sup" className="text-[15px]" style={{ color: "var(--dm-txt)" }}>
              {t.sup_lbl}
            </label>
            <textarea
              id="dm-sup"
              rows={3}
              value={sup}
              onChange={(e) => setSup(e.target.value)}
              placeholder={t.sup_ph}
              className="w-full rounded-none border px-3.5 py-3 text-base"
              style={{ borderColor: "var(--dm-hi)", background: "var(--dm-shade)", color: "var(--dm-txt)" }}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => {
                const v = sup.trim();
                if (!v) {
                  setSupMsg(t.sup_empty);
                  return;
                }
                setSupMsg("");
                onResubmit(v);
              }}
              className="min-h-12 px-7 text-lg font-extrabold"
              style={{ background: "var(--dm-hi)", color: "var(--dm-black)", clipPath: CUT_CORNERS, fontFamily: bigFont(en) }}
            >
              {t.re_btn}
            </button>
            {supMsg && (
              <span className="text-sm" style={{ color: "var(--dm-dim)" }}>
                {supMsg}
              </span>
            )}
          </div>
        </>
      )}

      {c.asn > 0 && (
        <p className="mt-4 text-sm" style={{ color: "var(--dm-dim)" }}>
          {fmt(t.asn, c.asn)}
        </p>
      )}
    </div>
  );
}
