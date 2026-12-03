export type DimId = "tolerance" | "objective" | "options" | "net_value";
export type RoleId = "intake" | DimId | "scribe";
export type Size = "small" | "medium" | "large" | "critical";
export type Verdict = "pass" | "conditional" | "veto" | "hold";
export type RuinRisk = "none" | "possible" | "likely";
export type Reversibility = "reversible" | "costly" | "irreversible";
export type CostLevel = "low" | "high";
export type Downside = "bounded" | "unbounded";
export type Upside = "capped" | "high";

/** 结论五类 + 表决不成立 */
export type VerdictKind = "go" | "trial" | "alt" | "no" | "wait" | "err";

/** 模型档位：auto 按角色与规模自动选择，key 使用工具设置里密钥对应的模型 */
export type ModelTier = "quick" | "default" | "complex";
export type ModelChoice = "auto" | ModelTier | "key";

export type LayoutVariant = "A" | "B";
export type LangChoice = "auto" | "zh" | "ja" | "en";

export type IntakeGap = {
  gap: string;
  affects: string;
  flips_conclusion: boolean;
};

export type IntakeFacts = {
  facts: string[];
  locale: string;
  resources: Record<string, string>;
  stated_constraints: string[];
  user_claims: string[];
  common_assumptions: string[];
  gaps: IntakeGap[];
  questions: string[];
};

export type OptionItem = {
  id: string;
  name: string;
  description: string;
  feasible: boolean;
  violated_constraint: string;
};

export type Evaluation = {
  option_id: string;
  option_name: string;
  probability: string;
  payoff: string;
  total_cost: string;
  opportunity_cost: string;
  downside: Downside;
  upside: Upside;
  net_rank: number;
};

export type DimDetail = {
  ruin_risk?: string;
  reversibility?: string;
  cost_level?: string;
  worst_case?: string;
  max_safe_scale?: string;
  objective?: string;
  constraints?: string[];
  demoted?: string[];
  options?: OptionItem[];
  evaluations?: Evaluation[];
  best?: string;
  runner_up?: string;
  proposal_vs_best?: string;
};

export type DimResult = {
  dimension: DimId;
  verdict: Verdict;
  summary: string;
  findings: string[];
  assumptions: string[];
  questions: string[];
  conditions: string[];
  detail: DimDetail;
  /** 已校正或无法识别的字段 */
  warn: string[];
  /** 无法识别、导致本维结果不能套用规则的字段 */
  bad: string[];
};

export type DimResults = Partial<Record<DimId, DimResult>>;

export type ScribeResult = {
  headline: string;
  reason: string;
  next_step: string;
  watch: string[];
};

export type MergedCondition = {
  t: string;
  src: DimId[];
  /** 来自容错 max_safe_scale 的规模上限 */
  safe?: boolean;
};

export type HoldItem = {
  dim: DimId;
  /** 该维的 findings（为空时为 summary） */
  lines: string[];
  /** 格式异常时列出无法识别的字段 */
  badFields?: string[];
};

export type PickedOption = {
  id: string;
  name: string;
  desc: string;
  payoff: string;
  cost: string;
};

/** decide() 的动作代码，由界面按语言渲染 */
export type ActionCode =
  | "bad"
  | "ruin"
  | "obj"
  | "hold"
  | "hold_critical"
  | "opt"
  | "o2"
  | "o3"
  | "alt"
  | "go"
  | "trial"
  | "costly"
  | "irr_small"
  | "irr";

export type NoteCode = "small" | "go" | "trial" | "costly" | "irr_small" | "irr";

export type Decision = {
  kind: VerdictKind;
  act?: ActionCode;
  note?: NoteCode;
  defer?: boolean;
  by?: DimId[];
  conds: MergedCondition[];
  asn: number;
  holds: HoldItem[];
  size: Size;
  best?: string;
  vs?: string;
  pick?: PickedOption;
};
