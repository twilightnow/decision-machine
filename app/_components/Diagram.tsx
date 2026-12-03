"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DIM_IDS, SIZE_STAGES } from "@/lib/decision-machine/engine";
import type { CoreState, DmStrings, SeatState } from "@/lib/decision-machine/i18n";
import type { DimId, LayoutVariant, Size } from "@/lib/decision-machine/types";
import { bigFont, CORE_COLOR, DONE_STATES, FONT_MONO, SEAT_COLOR, wlen } from "./visual";

type Pt = [number, number];

type DiagramProps = {
  layout: LayoutVariant;
  seats: Record<DimId, SeatState>;
  core: CoreState;
  size: Size;
  running: boolean;
  /** 刚审完的维度，白光一闪 */
  lockId: DimId | null;
  t: DmStrings;
  en: boolean;
};

type Geometry = { W: number; H: number };

const pts = (a: Pt[]) => a.map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" ");
const isOff = (v: SeatState) => v === "skip" || v === "abort";
const isDone = (v: SeatState) => DONE_STATES.includes(v);
const SETTLED: readonly CoreState[] = ["go", "no", "alt", "trial"];

function stageOf(size: Size, id: DimId): number | null {
  const i = SIZE_STAGES[size].findIndex((g) => g.includes(id));
  return i < 0 ? null : i + 1;
}

function seatPaint(v: SeatState) {
  const c = SEAT_COLOR[v];
  const dn = isDone(v);
  const dim = isOff(v);
  const fill = dim
    ? "var(--dm-fill-skip)"
    : v === "busy"
      ? "url(#dm-hz)"
      : v === "hold"
        ? "url(#dm-hzw)"
        : dn
          ? c
          : "var(--dm-fill-idle)";
  const ink =
    dn && v !== "hold"
      ? v === "veto" || v === "err"
        ? "var(--dm-ng-ink)"
        : "var(--dm-black)"
      : dim
        ? "var(--dm-ink-skip)"
        : v === "hold"
          ? "var(--dm-warn)"
          : v === "busy"
            ? "var(--dm-txt)"
            : "var(--dm-hi)";
  const stroke = dim ? "var(--dm-stroke-skip)" : dn ? c : "var(--dm-hi)";
  const halo = v === "busy" || v === "hold";
  return { c, dn, dim, fill, ink, stroke, halo };
}

const haloStyle = (on: boolean, w = 6) =>
  on ? { stroke: "var(--dm-black)", strokeWidth: w, paintOrder: "stroke" as const } : {};

function Defs({ W, H, tape }: Geometry & { tape?: boolean }) {
  return (
    <>
      <filter id="dm-gl" filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
        <feGaussianBlur stdDeviation="4" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <pattern id="dm-hz" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="20" height="20" style={{ fill: "var(--dm-hz-busy)" }} />
        <rect width="10" height="20" style={{ fill: "var(--dm-org)", fillOpacity: 0.6 }} />
      </pattern>
      <pattern id="dm-hzw" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <rect width="20" height="20" style={{ fill: "var(--dm-hz-hold)" }} />
        <rect width="10" height="20" style={{ fill: "var(--dm-warn)", fillOpacity: 0.32 }} />
      </pattern>
      {tape && (
        <pattern id="dm-tape" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <rect width="16" height="16" style={{ fill: "var(--dm-black)" }} />
          <rect width="8" height="16" style={{ fill: "var(--dm-org)" }} />
        </pattern>
      )}
    </>
  );
}

/** 审议中的字闪烁 */
function Blink({ on, children }: { on: boolean; children: ReactNode }) {
  const reduce = useReducedMotion();
  if (!on || reduce) return <g>{children}</g>;
  return (
    <motion.g animate={{ opacity: [1, 1, 0.25, 0.25] }} transition={{ duration: 1, repeat: Infinity, times: [0, 0.5, 0.5, 1], ease: "linear" }}>
      {children}
    </motion.g>
  );
}

/** 审完一格白光一闪 */
function LockFlash({ points, on }: { points: string; on: boolean }) {
  const reduce = useReducedMotion();
  if (!on || reduce) return null;
  return (
    <motion.polygon
      points={points}
      style={{ fill: "none", stroke: "var(--dm-ng)" }}
      initial={{ opacity: 1, strokeWidth: 5 }}
      animate={{ opacity: 0, strokeWidth: 2 }}
      transition={{ duration: 0.42, ease: "linear" }}
    />
  );
}

function CoreDiamond({
  cx,
  cy,
  cr,
  cw,
  core,
  label,
  en,
  nar,
  labelSize,
  outerScale,
  maxFs,
  crK,
}: {
  cx: number;
  cy: number;
  cr: number;
  cw: number;
  core: CoreState;
  label: string;
  en: boolean;
  nar: boolean;
  labelSize: number;
  outerScale: number;
  maxFs: number;
  /** 字号相对菱形纵半径的比例 */
  crK: number;
}) {
  const oc = CORE_COLOR[core];
  const settled = SETTLED.includes(core);
  const diamond: Pt[] = [
    [cx, cy - cr],
    [cx + cw, cy],
    [cx, cy + cr],
    [cx - cw, cy],
  ];
  const sc = (k: number) => diamond.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k] as Pt);
  const fs = Math.round(Math.min(cr * crK, cw * 0.6, maxFs, (cw * 1.35) / wlen(label)));
  return (
    <g>
      <polygon points={pts(sc(outerScale))} style={{ fill: "var(--dm-bg)" }} />
      <polygon
        points={pts(diamond)}
        style={{ fill: settled ? oc : "var(--dm-fill-idle)", stroke: oc, strokeWidth: 2.5 }}
        filter="url(#dm-gl)"
      />
      <polygon points={pts(sc(0.84))} style={{ fill: "none", stroke: settled ? "var(--dm-black)" : oc, strokeOpacity: 0.35 }} />
      {!nar && (
        <text
          x={cx}
          y={cy - fs * 0.75}
          textAnchor="middle"
          style={{ fill: settled ? "var(--dm-black)" : oc, fillOpacity: 0.75, fontFamily: FONT_MONO }}
          fontSize={labelSize}
          letterSpacing="3"
        >
          RESOLUTION
        </text>
      )}
      <Blink on={core === "busy"}>
        <text
          x={cx}
          y={cy + fs * 0.36}
          textAnchor="middle"
          style={{
            fill: settled ? (core === "no" ? "var(--dm-ng-ink)" : "var(--dm-black)") : oc,
            fontFamily: bigFont(en),
          }}
          fontWeight={800}
          fontSize={fs}
        >
          {label}
        </text>
      </Blink>
    </g>
  );
}

function LayoutA({ W, H, seats, core, size, running, lockId, t, en }: DiagramProps & Geometry) {
  const nar = W < 520;
  const Wr = Math.min(W - 24, 1100);
  const Hr = H - 34;
  const g = nar ? 5 : 7;
  const ch = nar ? 14 : 24;
  const x0 = (W - Wr) / 2;
  const y0 = (H - Hr) / 2;
  const x1 = x0 + Wr;
  const y1 = y0 + Hr;
  const cx = W / 2;
  const cy = H / 2;
  const qw = (Wr - g) / 2;
  const qh = (Hr - g) / 2;
  const cr = Math.min(qh * 0.56, qw * 0.7);
  const cw = Math.min(qw * 0.42, cr * 1.45);
  const m = 10;
  const bl = Math.min(36, Wr * 0.06);
  const frame: Pt[] = (
    [
      [x0 + ch, y0],
      [x1, y0],
      [x1, y1 - ch],
      [x1 - ch, y1],
      [x0, y1],
      [x0, y0 + ch],
    ] as Pt[]
  ).map(([x, y]) => [x + (x < cx ? -m : m) * 0.5, y + (y < cy ? -m : m) * 0.5]);
  const corners: [number, number, number, number][] = [
    [x0 - m, y0 - m, 1, 1],
    [x1 + m, y0 - m, -1, 1],
    [x0 - m, y1 + m, 1, -1],
    [x1 + m, y1 + m, -1, -1],
  ];
  const Q: Pt[] = [
    [x0, y0],
    [x0 + qw + g, y0],
    [x0, y0 + qh + g],
    [x0 + qw + g, y0 + qh + g],
  ];

  return (
    <svg width={W} height={H} className="absolute inset-0">
      <defs>
        <Defs W={W} H={H} />
      </defs>
      <polygon points={pts(frame)} style={{ fill: "none", stroke: "var(--dm-hi)", strokeOpacity: 0.35 }} />
      {corners.map(([x, y, sx, sy], i) => (
        <path
          key={i}
          d={`M${x + sx * bl},${y} L${x},${y} L${x},${y + sy * bl}`}
          style={{ fill: "none", stroke: "var(--dm-hi)", strokeOpacity: 0.7, strokeWidth: 2 }}
        />
      ))}
      {DIM_IDS.map((id, i) => {
        const [qx, qy] = Q[i];
        const v = seats[id];
        const p = seatPaint(v);
        const sg = stageOf(size, id);
        const lf = i % 2 === 0;
        const up = i < 2;
        const L = qx;
        const T = qy;
        const R = qx + qw;
        const B = qy + qh;
        const base: Pt[] = [
          [L, T],
          [R, T],
          [R, B],
          [L, B],
        ];
        const cut = up ? (lf ? 0 : 1) : lf ? 3 : 2;
        const poly = base.flatMap((pt, j): Pt[] => {
          if (j !== cut) return [pt];
          const pr = base[(j + 3) % 4];
          const nx = base[(j + 1) % 4];
          const tw = (a: Pt, b: Pt): Pt => [a[0] + Math.sign(b[0] - a[0]) * ch, a[1] + Math.sign(b[1] - a[1]) * ch];
          return [tw(pt, pr), tw(pt, nx)];
        });
        const word = v === "busy" ? t.busyword : t.txt[v];
        const nm = Math.max(16, Math.round(Math.min(qh * 0.15, qw * 0.09, 30)));
        const big = Math.round(Math.min(qh * 0.34, ((qw - cw) * 0.88) / (wlen(word) * 1.12), 78));
        const lab = nm + (nar ? 16 : 40);
        const ox = lf ? L + (qw - cw) / 2 : R - (qw - cw) / 2;
        const oy = up ? (T + lab + B) / 2 + big * 0.36 : (T + B - lab) / 2 + big * 0.36;
        const nx = lf ? L + (up ? ch + 10 : 14) : R - (up ? ch + 10 : 14);
        const anchor = lf ? "start" : "end";
        const ny = up ? T + nm + 12 : B - 14;
        const cy2 = up ? T + nm + 30 : B - nm - 20;
        const spot = running && v !== "busy";
        return (
          <g key={id} opacity={p.dim ? 0.7 : spot ? 0.42 : 1} style={spot ? { filter: "saturate(.35)" } : undefined}>
            <polygon
              points={pts(poly)}
              style={{ fill: p.fill, stroke: p.stroke, strokeOpacity: p.dn ? 1 : 0.7, strokeWidth: 2 }}
              filter={p.dn && !p.dim ? "url(#dm-gl)" : undefined}
            />
            <LockFlash key={`${id}-${v}`} points={pts(poly)} on={lockId === id} />
            <text x={nx} y={ny} textAnchor={anchor} style={{ fill: p.ink, fontFamily: bigFont(en), ...haloStyle(p.halo) }} fontWeight={800} fontSize={nm}>
              {t.dims[id][0]}
            </text>
            {!nar && (
              <text
                x={nx}
                y={cy2}
                textAnchor={anchor}
                style={{ fill: p.ink, fillOpacity: 0.8, fontFamily: FONT_MONO, ...haloStyle(p.halo, 3) }}
                fontSize={11}
                letterSpacing="2"
              >
                {`AXIS-0${i + 1} · ${sg ? `STAGE ${sg}` : "BYPASS"}`}
              </text>
            )}
            <Blink on={v === "busy"}>
              <text
                x={ox}
                y={oy}
                textAnchor="middle"
                style={{ fill: p.ink, fontFamily: bigFont(en), ...haloStyle(p.halo) }}
                fontWeight={800}
                fontSize={big}
                letterSpacing={(big * 0.1).toFixed(1)}
              >
                {word}
              </text>
            </Blink>
          </g>
        );
      })}
      <CoreDiamond
        cx={cx}
        cy={cy}
        cr={cr}
        cw={cw}
        core={core}
        label={t.out[core]}
        en={en}
        nar={nar}
        labelSize={10}
        outerScale={1.1}
        maxFs={72}
        crK={0.5}
      />
    </svg>
  );
}

function LayoutB({ W, H, seats, core, size, running, lockId, t, en }: DiagramProps & Geometry) {
  const nar = W < 520;
  const Wr = Math.min(W - 24, 1100);
  const Hr = H - 34;
  const x0 = (W - Wr) / 2;
  const y0 = (H - Hr) / 2;
  const y1 = y0 + Hr;
  const tan = Math.tan((Math.PI / 180) * 9);
  const Wu = Wr - Hr * tan;
  const g = nar ? 6 : 9;
  const S = (u: number, y: number): Pt => [x0 + u + (y1 - y) * tan, y];
  const w1 = Wu * (nar ? 0.2 : 0.17);
  const w2 = Wu * (nar ? 0.32 : 0.33);
  const ym = y0 + Hr * 0.5;
  const c1: Pt = [0, w1];
  const c2: Pt = [w1 + g, w1 + g + w2];
  const c3: Pt = [w1 + g + w2 + g, Wu];
  const R: Record<DimId, [Pt, number, number]> = {
    tolerance: [c1, y0, y1],
    objective: [c2, y0, ym - g / 2],
    options: [c2, ym + g / 2, y1],
    net_value: [c3, y0, y1],
  };
  const frame = [S(-8, y0 - 8), S(Wu + 8, y0 - 8), S(Wu + 8, y1 + 8), S(-8, y1 + 8)];
  const ticks: { x: number; y: number; l: number }[] = [];
  if (!nar) {
    for (const u of [c1[1] + g / 2, c2[1] + g / 2]) {
      for (let y = y0 + 14; y < y1 - 8; y += 14) {
        const [x, yy] = S(u, y);
        ticks.push({ x, y: yy, l: Math.round((y - y0) / 14) % 4 ? 3 : 7 });
      }
    }
  }

  const [na, nb] = R.net_value[0];
  const nw = nb - na;
  const scr = Math.max(30, Math.min(Hr * 0.2, nw * 0.2));
  const scw = scr * 1.25;
  const [sx, sy] = S(na + nw * 0.26, y0 + Hr * 0.4);

  return (
    <svg width={W} height={H} className="absolute inset-0">
      <defs>
        <Defs W={W} H={H} tape />
        {DIM_IDS.map((id) => {
          const [[a, b], yt, yb] = R[id];
          return (
            <clipPath key={id} id={`dm-cp-${id}`}>
              <polygon points={pts([S(a, yt), S(b, yt), S(b, yb), S(a, yb)])} />
            </clipPath>
          );
        })}
      </defs>
      <polygon points={pts(frame)} style={{ fill: "none", stroke: "var(--dm-hi)", strokeOpacity: 0.3 }} />
      {ticks.map((k, i) => (
        <line key={i} x1={k.x - k.l} y1={k.y} x2={k.x + k.l} y2={k.y} style={{ stroke: "var(--dm-hi)", strokeOpacity: 0.28 }} />
      ))}
      {DIM_IDS.map((id, i) => {
        const [[a, b], yt, yb] = R[id];
        const v = seats[id];
        const p = seatPaint(v);
        const sg = stageOf(size, id);
        const poly = [S(a, yt), S(b, yt), S(b, yb), S(a, yb)];
        const pw = b - a;
        const ph = yb - yt;
        const nm = Math.max(15, Math.round(Math.min(ph * 0.12, pw * 0.16, 28)));
        const word = v === "busy" ? t.busyword : t.txt[v];
        let big = Math.round(Math.min(ph * 0.3, pw * 0.32, id === "net_value" ? 96 : 70));
        const vertical = !en && pw < big * wlen(word) * 1.05;
        if (vertical) big = Math.round(Math.min(pw * 0.62, ph / ([...word].length * 1.25), 64));
        else big = Math.round(Math.min(big, (pw * 0.82) / (wlen(word) * 1.12)));
        const spot = running && v !== "busy";
        const idx = String(i + 1).padStart(2, "0");
        const is = Math.round(Math.min(ph * 0.62, pw * 0.7, 240));
        const [ix, iy] = S(b - 6, yb + is * 0.12);
        const [lx, ly] = S(a, yt);
        const cxp = id === "net_value" ? a + pw * 0.64 : (a + b) / 2;
        const cyp = id === "net_value" ? yt + ph * 0.7 : (yt + yb) / 2 + nm * 0.4;
        const [vx, vy] = S(cxp, cyp);
        const [tx, ty] = S(b - pw * 0.12, yb - ph * 0.1);
        const lh = big * 1.12;
        const vStart = vy - (([...word].length - 1) * lh) / 2 + big * 0.36;
        const wordStyle = { fill: p.ink, fontFamily: bigFont(en), ...haloStyle(p.halo) };
        return (
          <g key={id} opacity={p.dim ? 0.7 : spot ? 0.42 : 1} style={spot ? { filter: "saturate(.35)" } : undefined}>
            <polygon
              points={pts(poly)}
              style={{ fill: p.fill, stroke: p.stroke, strokeOpacity: p.dn ? 1 : 0.7, strokeWidth: 2 }}
              filter={p.dn && !p.dim ? "url(#dm-gl)" : undefined}
            />
            <LockFlash key={`${id}-${v}`} points={pts(poly)} on={lockId === id} />
            <g clipPath={`url(#dm-cp-${id})`}>
              <text
                x={ix}
                y={iy}
                textAnchor="end"
                style={{
                  fill: "none",
                  stroke: p.dn && v !== "hold" ? "var(--dm-black)" : p.ink,
                  strokeOpacity: p.dn ? 0.18 : 0.3,
                  strokeWidth: 2,
                  fontFamily: FONT_MONO,
                }}
                fontWeight={800}
                fontSize={is}
              >
                {idx}
              </text>
              {id === "net_value" && !nar && (
                <rect
                  x={tx - 130}
                  y={ty - 11}
                  width={260}
                  height={22}
                  style={{ fill: "url(#dm-tape)" }}
                  opacity={0.9}
                  transform={`rotate(-32 ${tx} ${ty})`}
                />
              )}
            </g>
            <text x={lx + 14} y={ly + nm + 10} style={wordStyle} fontWeight={800} fontSize={nm}>
              {t.dims[id][0]}
            </text>
            {(!nar || pw > 90) && (
              <text
                x={lx + 14}
                y={ly + nm + 28}
                style={{ fill: p.ink, fillOpacity: 0.8, fontFamily: FONT_MONO, ...haloStyle(p.halo, 3) }}
                fontSize={nar ? 9 : 11}
                letterSpacing="2"
              >
                {sg ? `STAGE ${sg}` : "BYPASS"}
              </text>
            )}
            <Blink on={v === "busy"}>
              {vertical ? (
                <text textAnchor="middle" style={wordStyle} fontWeight={800} fontSize={big}>
                  {[...word].map((chr, k) => (
                    <tspan key={k} x={vx} y={vStart + k * lh}>
                      {chr}
                    </tspan>
                  ))}
                </text>
              ) : (
                <text
                  x={vx}
                  y={vy + big * 0.36}
                  textAnchor="middle"
                  style={wordStyle}
                  fontWeight={800}
                  fontSize={big}
                  letterSpacing={(big * 0.08).toFixed(1)}
                >
                  {word}
                </text>
              )}
            </Blink>
          </g>
        );
      })}
      <g transform={`rotate(-10 ${sx} ${sy})`}>
        <CoreDiamond
          cx={sx}
          cy={sy}
          cr={scr}
          cw={scw}
          core={core}
          label={t.out[core]}
          en={en}
          nar={nar}
          labelSize={9}
          outerScale={1.14}
          maxFs={62}
          crK={0.55}
        />
      </g>
    </svg>
  );
}

export default function Diagram(props: DiagramProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geometry>({ W: 0, H: 0 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setGeo({ W: Math.round(width), H: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={ref} role="img" aria-label={props.t.fig_aria} className="relative my-2 mb-3.5 min-h-[clamp(340px,42vw,480px)]">
      {geo.W > 0 && geo.H > 0 && (props.layout === "B" ? <LayoutB {...props} {...geo} /> : <LayoutA {...props} {...geo} />)}
    </div>
  );
}
