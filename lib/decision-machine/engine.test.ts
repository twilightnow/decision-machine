import test from "node:test";
import assert from "node:assert/strict";
import { decide, norm, SIZE_DIMS } from "./engine.ts";
import type { DimId, DimResults, Size } from "./types.ts";

type RawDim = Record<string, unknown>;

function tol(verdict: string, reversibility: string, cost_level: string, ruin_risk = "none"): RawDim {
  return {
    verdict,
    summary: "容错",
    findings: [],
    assumptions: [],
    questions: [],
    conditions: [],
    detail: { ruin_risk, reversibility, cost_level, worst_case: "", max_safe_scale: "" },
  };
}

function nv(verdict: string, best: string | undefined, ranks: Record<string, number> = { o1: 1, o2: 2, o3: 3 }): RawDim {
  return {
    verdict,
    summary: "净值",
    findings: [],
    assumptions: [],
    questions: [],
    conditions: [],
    detail: {
      evaluations: Object.entries(ranks).map(([option_id, net_rank]) => ({
        option_id,
        option_name: option_id,
        probability: "",
        payoff: "",
        total_cost: "",
        opportunity_cost: "",
        downside: "bounded",
        upside: "capped",
        net_rank,
      })),
      ...(best === undefined ? {} : { best }),
      runner_up: "",
      proposal_vs_best: "",
    },
  };
}

function plain(verdict: string, detail: Record<string, unknown> = {}): RawDim {
  return { verdict, summary: "", findings: ["缺少关键情报"], assumptions: [], questions: [], conditions: [], detail };
}

const objectivePass = () => plain("pass", { objective: "目标", constraints: [], demoted: [] });
const optionsPass = () =>
  plain("pass", {
    options: [
      { id: "o1", name: "原方案", description: "", feasible: true, violated_constraint: "" },
      { id: "o2", name: "不做", description: "", feasible: true, violated_constraint: "" },
    ],
  });

function run(size: Size, raw: Partial<Record<DimId, RawDim>>) {
  const res: DimResults = {};
  for (const [id, r] of Object.entries(raw) as [DimId, RawDim][]) res[id] = norm(r, id);
  return decide(res, SIZE_DIMS[size], size);
}

const cases: { n: number; name: string; size: Size; raw: Partial<Record<DimId, RawDim>>; kind: string; act?: string; defer?: boolean }[] = [
  { n: 1, name: "可逆 + 低成本，原方案最优 → 可決（立即执行）", size: "medium",
    raw: { tolerance: tol("pass", "reversible", "low"), net_value: nv("pass", "o1") }, kind: "go", act: "go" },
  { n: 2, name: "可逆 + 高成本，原方案最优 → 試行", size: "medium",
    raw: { tolerance: tol("pass", "reversible", "high"), net_value: nv("pass", "o1") }, kind: "trial" },
  { n: 3, name: "容错否决 → 否決", size: "medium",
    raw: { tolerance: tol("veto", "irreversible", "high", "likely") }, kind: "no", act: "ruin" },
  { n: 4, name: "净值最优写成 \"o2 不做（按时睡）\" → 否決（不做最优）", size: "medium",
    raw: { tolerance: tol("pass", "reversible", "low"), net_value: nv("veto", "o2 不做（按时睡）", { o1: 2, o2: 1, o3: 3 }) },
    kind: "no", act: "o2" },
  { n: 5, name: "净值最优写成 \"o3（推迟）\" → 否決 + 暂缓", size: "medium",
    raw: { tolerance: tol("pass", "reversible", "low"), net_value: nv("veto", "o3（推迟）", { o1: 2, o2: 3, o3: 1 }) },
    kind: "no", act: "o3", defer: true },
  { n: 6, name: "净值最优为 o5 → 改案", size: "medium",
    raw: { tolerance: tol("pass", "reversible", "low"), net_value: nv("veto", "o5", { o1: 2, o2: 3, o5: 1 }) }, kind: "alt" },
  { n: 7, name: "任一维保留 → 保留", size: "medium",
    raw: { tolerance: tol("pass", "reversible", "low"), net_value: nv("hold", "o1") }, kind: "wait", act: "hold" },
  { n: 8, name: "不可逆 + 中规模 → 保留（应改按大或关键重审）", size: "medium",
    raw: { tolerance: tol("pass", "irreversible", "low"), net_value: nv("pass", "o1") }, kind: "wait", act: "irr_small" },
  { n: 9, name: "枚举带大小写和空格 → 校正后可決", size: "medium",
    raw: { tolerance: tol("PASS", " Reversible ", "LOW", " None "), net_value: nv(" Pass", "o1") }, kind: "go", act: "go" },
  { n: 10, name: "可逆性写成 \"能撤回吧\" → 保留（格式异常）", size: "medium",
    raw: { tolerance: tol("pass", "能撤回吧", "low"), net_value: nv("pass", "o1") }, kind: "wait", act: "bad" },
  { n: 11, name: "小规模，原方案最优 → 可決", size: "small",
    raw: { net_value: nv("pass", "o1") }, kind: "go", act: "go" },
  { n: 12, name: "净值没写最优项，o4 排名第 1 → 改案（改选缩小规模）", size: "medium",
    raw: { tolerance: tol("pass", "reversible", "low"), net_value: nv("veto", undefined, { o1: 2, o2: 3, o4: 1 }) }, kind: "alt" },
  { n: 13, name: "目标否决 → 否決", size: "large",
    raw: { tolerance: tol("pass", "reversible", "low"), objective: plain("veto"), options: optionsPass(), net_value: nv("pass", "o1") },
    kind: "no", act: "obj" },
  { n: 14, name: "选项否决且原方案仍最优 → 否決", size: "large",
    raw: { tolerance: tol("pass", "reversible", "low"), objective: objectivePass(), options: plain("veto"), net_value: nv("pass", "o1") },
    kind: "no", act: "opt" },
  { n: 15, name: "可撤回有折损 + 低成本 → 可決（留意撤回成本）", size: "medium",
    raw: { tolerance: tol("pass", "costly", "low"), net_value: nv("pass", "o1") }, kind: "go", act: "costly" },
  { n: 16, name: "不可逆 + 大规模，四维放行 → 可決", size: "large",
    raw: { tolerance: tol("pass", "irreversible", "low"), objective: objectivePass(), options: optionsPass(), net_value: nv("pass", "o1") },
    kind: "go", act: "irr" },
  { n: 17, name: "判定写成 \"通过\" → 保留（格式异常）", size: "medium",
    raw: { tolerance: tol("通过", "reversible", "low"), net_value: nv("pass", "o1") }, kind: "wait", act: "bad" },
];

for (const c of cases) {
  test(`decide #${c.n} ${c.name}`, () => {
    // 3：容错否决后净值中止，裁定只计已审维度
    const d = c.n === 3
      ? decide({ tolerance: norm(c.raw.tolerance, "tolerance") }, ["tolerance"], c.size)
      : run(c.size, c.raw);
    assert.equal(d.kind, c.kind);
    if (c.act) assert.equal(d.act, c.act);
    assert.equal(Boolean(d.defer), Boolean(c.defer));
  });
}

test("decide #6/#12 改案指向正确选项", () => {
  const d6 = run("medium", cases[5].raw);
  assert.equal(d6.best, "o5");
  const d12 = run("medium", cases[11].raw);
  assert.equal(d12.best, "o4");
});

test("decide #10/#17 格式异常写明哪一维、哪个字段", () => {
  const d10 = run("medium", cases[9].raw);
  assert.deepEqual(d10.holds, [{ dim: "tolerance", lines: [], badFields: ["reversibility"] }]);
  const d17 = run("medium", cases[16].raw);
  assert.deepEqual(d17.holds[0].badFields, ["verdict"]);
});
