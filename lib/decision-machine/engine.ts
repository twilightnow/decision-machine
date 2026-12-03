import type {
  Decision,
  DimDetail,
  DimId,
  DimResult,
  DimResults,
  Evaluation,
  IntakeFacts,
  IntakeGap,
  MergedCondition,
  OptionItem,
  PickedOption,
  ScribeResult,
  Size,
  Verdict,
} from "./types.ts";

// ── 结构常量 ─────────────────────────────────────────────────────────────────

export const DIM_IDS: readonly DimId[] = ["tolerance", "objective", "options", "net_value"];

export const SIZE_IDS: readonly Size[] = ["small", "medium", "large", "critical"];

/** 各规模参与审议的维度 */
export const SIZE_DIMS: Record<Size, DimId[]> = {
  small: ["net_value"],
  medium: ["tolerance", "net_value"],
  large: ["tolerance", "objective", "options", "net_value"],
  critical: ["tolerance", "objective", "options", "net_value"],
};

/** 各规模的审议分段；同一段内并行 */
export const SIZE_STAGES: Record<Size, DimId[][]> = {
  small: [["net_value"]],
  medium: [["tolerance"], ["net_value"]],
  large: [["tolerance", "objective"], ["options"], ["net_value"]],
  critical: [["tolerance", "objective"], ["options"], ["net_value"]],
};

/** 情报整理可提出的问题上限 */
export const QUESTION_LIMIT: Record<Size, number> = {
  small: 0,
  medium: 1,
  large: 1,
  critical: 2,
};

export const ENUM = {
  verdict: ["pass", "conditional", "veto", "hold"],
  ruin_risk: ["none", "possible", "likely"],
  reversibility: ["reversible", "costly", "irreversible"],
  cost_level: ["low", "high"],
  downside: ["bounded", "unbounded"],
  upside: ["capped", "high"],
} as const;

export function isSize(value: unknown): value is Size {
  return typeof value === "string" && (SIZE_IDS as readonly string[]).includes(value);
}

export function isDimId(value: unknown): value is DimId {
  return typeof value === "string" && (DIM_IDS as readonly string[]).includes(value);
}

// ── 校正 ─────────────────────────────────────────────────────────────────────

type Raw = Record<string, unknown>;

const isObj = (x: unknown): x is Raw => typeof x === "object" && x !== null && !Array.isArray(x);
const str = (x: unknown): string => (x === undefined || x === null ? "" : String(x));
const strArr = (a: unknown): string[] =>
  Array.isArray(a) ? a.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : [];

/** 选项编号：从 "o2 不做（按时睡）" 一类写法中只取 "o2" */
export function oid(x: unknown): string {
  const m = str(x).match(/o\s*(\d+)/i);
  return m ? `o${m[1]}` : str(x);
}

/** 忽略大小写和多余文字识别枚举值；识别不了返回 null */
export function pick1<T extends string>(x: unknown, list: readonly T[]): T | null {
  const t = str(x).toLowerCase();
  for (const v of [...list].sort((a, b) => b.length - a.length)) {
    if (new RegExp(`(^|[^a-z])${v}([^a-z]|$)`).test(t)) return v;
  }
  return null;
}

export function normDetail(d: unknown): DimDetail {
  if (!isObj(d)) return {};
  const out: DimDetail = { ...(d as DimDetail) };
  if (Array.isArray(d.options)) {
    out.options = d.options.filter(isObj).map((o) => ({ ...(o as unknown as OptionItem), id: oid(o.id) }));
  }
  if (Array.isArray(d.evaluations)) {
    out.evaluations = d.evaluations
      .filter(isObj)
      .map((e) => ({ ...(e as unknown as Evaluation), option_id: oid(e.option_id) }));
  }
  if ("best" in d) out.best = oid(d.best);
  if ("runner_up" in d) out.runner_up = oid(d.runner_up);
  return out;
}

/** 校正某一维的模型输出；关键字段识别不了时记入 bad，decide() 据此判保留 */
export function norm(r: unknown, id: DimId): DimResult {
  if (!isObj(r)) throw new Error("malformed_response");
  const warn: string[] = [];
  const bad: string[] = [];

  let verdict: Verdict | null = pick1(r.verdict, ENUM.verdict);
  if (!verdict) {
    warn.push("verdict");
    bad.push("verdict");
    verdict = "hold";
  }

  const d = normDetail(r.detail);

  if (id === "tolerance") {
    for (const k of ["ruin_risk", "reversibility", "cost_level"] as const) {
      const x = pick1(d[k], ENUM[k]);
      if (x) d[k] = x;
      else {
        warn.push(k);
        bad.push(k);
      }
    }
  }

  if (id === "objective") {
    d.constraints = strArr(d.constraints);
    d.demoted = strArr(d.demoted);
  }

  if (id === "options" && d.options) {
    d.options = d.options.map((o) => ({
      id: o.id,
      name: str(o.name),
      description: str(o.description),
      feasible: typeof o.feasible === "boolean" ? o.feasible : !/false|否|不可/.test(str(o.feasible)),
      violated_constraint: str(o.violated_constraint),
    }));
  }

  if (id === "net_value") {
    const ev: Evaluation[] = (d.evaluations ?? []).map((e) => {
      const n = parseInt(str(e.net_rank), 10);
      return {
        option_id: e.option_id,
        option_name: str(e.option_name),
        probability: str(e.probability),
        payoff: str(e.payoff),
        total_cost: str(e.total_cost),
        opportunity_cost: str(e.opportunity_cost),
        net_rank: Number.isFinite(n) ? n : 99,
        downside: pick1(e.downside, ENUM.downside) ?? "bounded",
        upside: pick1(e.upside, ENUM.upside) ?? "capped",
      };
    });
    d.evaluations = ev;
    const ids = ev.map((e) => e.option_id);
    if (!d.best || !ids.includes(d.best)) {
      const top = [...ev].sort((a, b) => a.net_rank - b.net_rank)[0];
      if (top) {
        warn.push("best");
        d.best = top.option_id;
      } else {
        warn.push("evaluations");
        bad.push("evaluations");
      }
    }
  }

  return {
    dimension: id,
    verdict,
    summary: str(r.summary),
    findings: strArr(r.findings).slice(0, 3),
    assumptions: strArr(r.assumptions),
    questions: strArr(r.questions),
    conditions: strArr(r.conditions),
    detail: d,
    warn,
    bad,
  };
}

export function normIntake(r: unknown, size: Size): IntakeFacts {
  if (!isObj(r)) throw new Error("malformed_response");
  const resources: Record<string, string> = {};
  if (isObj(r.resources)) {
    for (const [k, v] of Object.entries(r.resources)) resources[k] = str(v);
  }
  const gaps: IntakeGap[] = Array.isArray(r.gaps)
    ? r.gaps.filter(isObj).map((g) => ({
        gap: str(g.gap),
        affects: str(g.affects),
        flips_conclusion: g.flips_conclusion === true,
      }))
    : [];
  return {
    facts: strArr(r.facts),
    locale: str(r.locale),
    resources,
    stated_constraints: strArr(r.stated_constraints),
    user_claims: strArr(r.user_claims),
    common_assumptions: strArr(r.common_assumptions),
    gaps,
    questions: strArr(r.questions).slice(0, QUESTION_LIMIT[size]),
  };
}

export function normScribe(r: unknown): ScribeResult | null {
  if (!isObj(r)) return null;
  return {
    headline: str(r.headline),
    reason: str(r.reason),
    next_step: str(r.next_step),
    watch: strArr(r.watch).slice(0, 2),
  };
}

/** 从模型文本中取出 JSON 对象（容忍代码块标记和前后多余文字） */
export function parseJsonText(text: string): unknown {
  const t = String(text || "")
    .replace(/^\s*```(?:json)?/i, "")
    .replace(/```\s*$/, "");
  const i = t.indexOf("{");
  const j = t.lastIndexOf("}");
  if (i < 0 || j < i) throw new Error("not_json");
  return JSON.parse(t.slice(i, j + 1));
}

// ── 条件合并 ─────────────────────────────────────────────────────────────────

const nrm = (t: string) => t.replace(/[\s，。、；：:,.;？?！!（）()「」“”"'…\-—·]/g, "");

function grams(t: string): Set<string> {
  const x = nrm(t);
  const g = new Set<string>();
  for (let i = 0; i < x.length - 1; i++) g.add(x.slice(i, i + 2));
  return g;
}

function sim(a: string, b: string): number {
  const A = grams(a);
  const B = grams(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  A.forEach((x) => {
    if (B.has(x)) n++;
  });
  return n / Math.min(A.size, B.size);
}

/** 合并各维相近的执行条件 */
export function mergeConditions(items: { t: string; src: DimId; safe?: boolean }[]): MergedCondition[] {
  const out: MergedCondition[] = [];
  for (const it of items) {
    const m = out.find((o) => sim(o.t, it.t) >= 0.4);
    if (m) {
      if (!m.src.includes(it.src)) m.src.push(it.src);
      if (it.t.length > m.t.length) {
        m.t = it.t;
        m.safe = it.safe;
      }
    } else {
      out.push({ t: it.t, src: [it.src], ...(it.safe ? { safe: true } : {}) });
    }
  }
  return out;
}

// ── 程序裁定 ─────────────────────────────────────────────────────────────────

function pickOption(best: string, res: DimResults): PickedOption {
  const ev = res.net_value?.detail.evaluations?.find((e) => e.option_id === best);
  const op = res.options?.detail.options?.find((o) => o.id === best);
  return {
    id: best,
    name: op?.name || ev?.option_name || "",
    desc: op?.description || "",
    payoff: ev?.payoff || "",
    cost: ev?.total_cost || "",
  };
}

/**
 * 按方案「结论规则」顺序判定，命中即止。
 * @param res 各维校正后的结果
 * @param run 本次应参与裁定的维度
 * @param size 决策规模
 */
export function decide(res: DimResults, run: readonly DimId[], size: Size): Decision {
  const empty: Decision = { kind: "err", conds: [], asn: 0, holds: [], size };
  const got: DimResult[] = [];
  for (const id of run) {
    const r = res[id];
    if (!r) return empty;
    got.push(r);
  }

  const tol = res.tolerance;
  const nv = res.net_value;

  const condItems: { t: string; src: DimId; safe?: boolean }[] = [];
  if (tol?.detail.max_safe_scale) condItems.push({ t: tol.detail.max_safe_scale, src: "tolerance", safe: true });
  for (const r of got) for (const t of r.conditions) condItems.push({ t, src: r.dimension });

  const asn = got.reduce((n, r) => n + r.assumptions.length, 0);
  const holds = got
    .filter((r) => r.verdict === "hold")
    .map((r) => ({ dim: r.dimension, lines: r.findings.length ? r.findings : [r.summary] }));
  const base = { conds: mergeConditions(condItems), asn, holds, size };

  // 1. 关键字段格式异常 → 保留
  const badDims = got.filter((r) => r.bad.length);
  if (badDims.length) {
    return {
      ...base,
      kind: "wait",
      act: "bad",
      by: badDims.map((r) => r.dimension),
      holds: badDims.map((r) => ({ dim: r.dimension, lines: [], badFields: r.bad })),
    };
  }
  // 2. 容错否决 → 否決
  if (tol && tol.verdict === "veto") return { ...base, kind: "no", act: "ruin", by: ["tolerance"] };
  // 3. 目标否决 → 否決
  if (res.objective && res.objective.verdict === "veto") return { ...base, kind: "no", act: "obj", by: ["objective"] };
  // 4. 任一维保留 → 保留
  if (holds.length) return { ...base, kind: "wait", act: size === "critical" ? "hold_critical" : "hold" };

  const best = nv?.detail.best;
  // 5. 选项否决且原方案仍最优 → 否決
  if (res.options && res.options.verdict === "veto" && (!best || best === "o1")) {
    return { ...base, kind: "no", act: "opt", by: ["options"] };
  }

  if (nv && (nv.verdict === "veto" || (best && best !== "o1"))) {
    // 6. 不做最优 → 否決
    if (best === "o2") return { ...base, kind: "no", act: "o2", by: ["net_value"] };
    const vs = nv.detail.proposal_vs_best;
    if (best) {
      const pick = pickOption(best, res);
      // 7. 推迟最优 → 否決 + 暂缓
      if (best === "o3") return { ...base, kind: "no", defer: true, act: "o3", by: ["net_value"], vs, best, pick };
      // 8. 其他选项最优 → 改案
      return { ...base, kind: "alt", act: "alt", vs, best, pick };
    }
  }

  // 9. 原方案最优，按容错结果
  if (!tol) return { ...base, kind: "go", act: "go", note: "small" };
  const rev = tol.detail.reversibility;
  const cost = tol.detail.cost_level;
  if (rev === "reversible" && cost === "low") return { ...base, kind: "go", act: "go", note: "go" };
  if (rev !== "irreversible" && cost === "high") return { ...base, kind: "trial", act: "trial", note: "trial" };
  if (rev === "costly") return { ...base, kind: "go", act: "costly", note: "costly" };
  if (rev === "irreversible" && (size === "small" || size === "medium")) {
    return { ...base, kind: "wait", act: "irr_small", note: "irr_small" };
  }
  return { ...base, kind: "go", act: "irr", note: "irr" };
}

/**
 * 实际交给 decide() 的维度：容错否决后中止的维度不计入。
 */
export function effectiveRun(res: DimResults, run: readonly DimId[]): DimId[] {
  const vetoed = res.tolerance?.verdict === "veto";
  return run.filter((id) => res[id] || !vetoed);
}
