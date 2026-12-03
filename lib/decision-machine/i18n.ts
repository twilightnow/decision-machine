import type { Lang } from "../i18n.ts";
import type { ActionCode, DimId, ModelChoice, NoteCode, Size, VerdictKind } from "./types.ts";

/** 维度格子的状态 */
export type SeatState =
  | "idle"
  | "skip"
  | "busy"
  | "pass"
  | "conditional"
  | "veto"
  | "hold"
  | "alt"
  | "err"
  | "abort";

/** 决议核显示的状态 */
export type CoreState = "idle" | "busy" | VerdictKind;

export type DmStrings = {
  tbar: string;
  help_aria: string;
  set_aria: string;
  help_intro: string;
  help_dims: Record<DimId, string>;
  help_intake: string;
  help_rules: string;
  help_scale: string;
  help_disclaimer: string;
  motto: string;
  lbl_q: string;
  ph_q: string;
  lbl_bf: string;
  ph_ctx: string;
  lbl_scale: string;
  btn_go: string;
  fig_aria: string;
  det_sum: string;
  hist_h: string;
  dims: Record<DimId, [string, string]>;
  sizes: Record<Size, string>;
  txt: Record<SeatState, string>;
  out: Record<CoreState, string>;
  busyword: string;
  defname: Record<string, string>;
  L: Record<string, string>;
  models: Record<ModelChoice, string>;
  roles: { intake: string; scribe: string };
  set_layout: string;
  lay_A: string;
  lay_B: string;
  set_model: string;
  set_lang: string;
  lang_auto: string;
  set_note: string;
  skipped: string;
  aborted: string;
  lost: string;
  k_ruin: string;
  k_rev: string;
  k_cost: string;
  k_worst: string;
  k_safe: string;
  k_obj: string;
  t_cons: string;
  t_dem: string;
  infeasible: string;
  k_prob: string;
  k_pay: string;
  k_c: string;
  k_opp: string;
  down_b: string;
  down_u: string;
  up_h: string;
  up_c: string;
  t_cond: string;
  t_unk: string;
  assume: string;
  safe_pre: string;
  act: Record<ActionCode, string>;
  note: Record<NoteCode, string>;
  bad_fields: string;
  l_warn: string;
  h_defer: string;
  v_err: string;
  ruled: string;
  h_watch: string;
  h_sel: string;
  h_cond: string;
  fold: string;
  h_block: string;
  sup_lbl: string;
  sup_ph: string;
  re_btn: string;
  asn: string;
  sup_empty: string;
  sup_tag: string;
  qa: string;
  ask_h: string;
  ask_p: string;
  ask_ph: string;
  ask_go: string;
  ask_skip: string;
  detn: string;
  e_key: string;
  e_badkey: string;
  e_rate: string;
  e_gen: string;
  e_fmt: string;
  go_settings: string;
  m_noq: string;
  m_intake: string;
  m_wait: string;
  m_re: string;
  m_stage: string;
  par: string;
  sep: string;
  list_sep: string;
  m_scribe: string;
  m_ifail: string;
  l_accept: string;
  l_istart: string;
  l_idone: string;
  l_wait: string;
  l_got: string;
  l_skip: string;
  l_fail: string;
  l_abort: string;
  l_start: string;
  l_veto: string;
  l_lost: string;
  l_rule: string;
  l_sok: string;
  l_sng: string;
  l_end: string;
  l_model: string;
  c_next: string;
  copy: string;
  copied: string;
  hist_clear: string;
};

const zh: DmStrings = {
  tbar: "審議進行中",
  help_aria: "这是什么",
  set_aria: "设定",
  help_intro: "本工具将一项决策依次交由四个维度审议：",
  help_dims: {
    tolerance: "是否存在出局风险、能否撤回",
    objective: "唯一的优化目标及约束",
    options: "可执行做法的集合",
    net_value: "各选项收益与成本的比较",
  },
  help_intake: "审议前先整理输入的情报；关键信息缺失时，先提出问题。",
  help_rules: "结论由固定规则汇总得出，分为可决、试行、改案、否决、保留五类。",
  help_scale: "规模决定参与审议的维度：小为净值；中为容错、净值；大与关键为全部四维，关键规模在信息不足时一律保留。",
  help_disclaimer: "结论仅供参考。涉及健康、法律或大额财务的决定，请以专业意见为准。",
  motto: "先为不可胜，以待敌之可胜。",
  lbl_q: "议案 / PROPOSAL",
  ph_q: "例：要不要换一台新电脑",
  lbl_bf: "情报 / BRIEFING（可选）",
  ph_ctx: "写下背景、顾虑，以及大概能花多少",
  lbl_scale: "决策规模 / SCALE",
  btn_go: "審議",
  fig_aria: "四维审议图",
  det_sum: "审议详情 / DETAIL",
  hist_h: "审议记录",
  dims: {
    tolerance: ["容错", "会不会彻底出局？能否撤回？"],
    objective: ["目标", "唯一要优化的是什么？哪些只是约束？"],
    options: ["选项", "除了做与不做，还有什么做法？"],
    net_value: ["净值", "概率×回报−全部成本，谁最高？"],
  },
  sizes: { small: "小", medium: "中", large: "大", critical: "关键" },
  txt: { idle: "待機", skip: "略", busy: "審議", pass: "承認", conditional: "条件", veto: "否決", hold: "保留", alt: "改案", err: "途絶", abort: "中止" },
  out: { idle: "待機", busy: "審議", go: "可決", trial: "試行", alt: "改案", no: "否決", wait: "保留", err: "不成立" },
  busyword: "審議中",
  defname: { o1: "原方案", o2: "不做", o3: "推迟", o4: "缩小规模" },
  L: { none: "无", possible: "可能", likely: "很可能", reversible: "可撤回", costly: "撤回有折损", irreversible: "不可逆", low: "低", high: "高" },
  models: { auto: "自动（按规模）", quick: "快速档", default: "标准档", complex: "强力档", key: "跟随工具设置的模型" },
  roles: { intake: "情报整理", scribe: "书记" },
  set_layout: "版式 / LAYOUT",
  lay_A: "A · 四象限",
  lay_B: "B · 斜向流程",
  set_model: "模型 / MODEL",
  set_lang: "语言 / LANGUAGE",
  lang_auto: "跟随浏览器",
  set_note: "自动：情报整理与书记用快速档，四维用标准档，关键规模的四维用强力档。档位按工具设置里当前生效的服务商换算成具体模型。设定保存在本浏览器。",
  skipped: "本规模略过",
  aborted: "前序维度已否决，本维不再审议。",
  lost: "通信途絶",
  k_ruin: "出局风险",
  k_rev: "可逆性",
  k_cost: "成本量级",
  k_worst: "最坏情况",
  k_safe: "安全规模",
  k_obj: "唯一目标",
  t_cons: "CONSTRAINTS / 约束",
  t_dem: "DEMOTED / 降级",
  infeasible: "不可行：",
  k_prob: "概率：",
  k_pay: "回报：",
  k_c: "成本：",
  k_opp: "机会成本：",
  down_b: "下限有限",
  down_u: "下限无底",
  up_h: "上限高",
  up_c: "上限有限",
  t_cond: "CONDITIONS / 执行条件",
  t_unk: "UNKNOWNS / 情报缺口",
  assume: "假设 {0} 条",
  safe_pre: "规模上限：",
  act: {
    bad: "保留：{0}的结果格式异常，无法套用执行规则",
    ruin: "驳回：存在出局风险，且无法缩小到安全规模",
    obj: "驳回：议案不服务于真正的目标",
    hold: "挂起：关键情报缺失，结论可能翻转",
    hold_critical: "挂起：关键决策，补全情报前不得决定",
    opt: "驳回：原方案违反你明说的硬性要求",
    o2: "驳回：「不做」的净值最高",
    o3: "驳回：现在不做，暂缓再议",
    alt: "改选：{0}",
    go: "立即执行",
    trial: "先小规模试，再决定",
    costly: "执行，留意撤回成本",
    irr_small: "挂起：不可逆的事不该按小、中规模审",
    irr: "执行：不可逆，已经四维全审",
  },
  note: {
    small: "小决策只审净值，默认可逆、低成本。若事实并非如此，请改按\"中\"以上重审。",
    go: "可逆且低成本，不必再花时间斟酌。",
    trial: "可逆但成本高：先以最小代价验证，再决定是否全量投入。",
    costly: "可撤回但有折损，执行前确认能接受这部分损失。",
    irr_small: "请改按\"大\"或\"关键\"重新审议，补齐目标与选项两维。",
    irr: "不可逆，但不会出局，且四维均已放行。",
  },
  bad_fields: "无法识别的字段：{0}。请重新审议，或在设定中换用更强的模型。",
  l_warn: "输出不规范，已校正或无法识别：{0}",
  h_defer: "DEFER // 暂缓，满足以下条件再议",
  v_err: "有维度通信途絶，表决不成立。请重新提交。",
  ruled: "程序裁定：",
  h_watch: "WATCH // 出现以下情况时重新审议",
  h_sel: "SELECTED // 改选方案",
  h_cond: "CONDITIONS // 执行前须逐项满足",
  fold: "原方案的执行条件 {0} 条（仅在日后仍按原方案执行时适用）",
  h_block: "BLOCKED // 卡在这里",
  sup_lbl: "补充情报",
  sup_ph: "把上面缺的信息写在这里",
  re_btn: "补全情报，重新审议",
  asn: "各维另作了 {0} 条假设，详见下方审议详情。",
  sup_empty: "先写下要补充的情报。",
  sup_tag: "【补充情报】",
  qa: "问：{0} 答：{1}",
  ask_h: "情报补充",
  ask_p: "以下 {0} 个问题的答案可能改变结论。能答就答，不知道可留空。",
  ask_ph: "已知情报填于此处",
  ask_go: "带着回答审议",
  ask_skip: "跳过，直接审议",
  detn: "{0} 维已出结果，展开查看理由、选项与净值排名",
  e_key: "決策機需要你自己的 AI API Key：请先在工具设置中配置。",
  e_badkey: "已保存的 API Key 无效或已过期，请在工具设置中更新。",
  e_rate: "请求过密，稍后再提交",
  e_gen: "通信异常",
  e_fmt: "返回格式不对",
  go_settings: "前往工具设置",
  m_noq: "未输入议案。",
  m_intake: "情报整理中……",
  m_wait: "等待你回答开议前问询……",
  m_re: "重新整理情报……",
  m_stage: "第 {0}/{1} 段：{2}{3}审议中……",
  par: "并行",
  sep: "、",
  list_sep: "；",
  m_scribe: "书记整理结论……",
  m_ifail: "情报整理失败：",
  l_accept: "议案受理 · 规模 {0} · 审议 {1} 维 · {2} 段",
  l_istart: "情报整理开始",
  l_idone: "事实 {0} 条 · 缺口 {1} 处 · 问询 {2} 个",
  l_wait: "等待操作员回答问询",
  l_got: "收到补充情报 {0} 条，重新整理",
  l_skip: "跳过问询",
  l_fail: "失败：",
  l_abort: "中止",
  l_start: "{0}审议开始",
  l_veto: "容错否决，后续审议中止",
  l_lost: "通信途絶：",
  l_rule: "程序裁定：{0} · {1}",
  l_sok: "决议书完成",
  l_sng: "未完成，显示程序原文",
  l_end: "审议结束 · 用时 {0}",
  l_model: "模型：",
  c_next: "NEXT ACTION / 下一步",
  copy: "复制",
  copied: "已复制",
  hist_clear: "清空记录",
};

const ja: DmStrings = {
  tbar: "審議進行中",
  help_aria: "これは何？",
  set_aria: "設定",
  help_intro: "このツールは、一つの決定を四つの軸で順に審議します。",
  help_dims: {
    tolerance: "致命的な損失のリスクがあるか、取り消せるか",
    objective: "最適化する唯一の目標と制約",
    options: "実行可能なやり方の一覧",
    net_value: "各選択肢のリターンとコストの比較",
  },
  help_intake: "審議の前に入力された情報を整理し、重要な情報が欠けている場合は先に質問します。",
  help_rules: "結論は固定のルールで集計され、可決・試行・改案・否決・保留の五種類に分かれます。",
  help_scale: "規模によって審議する軸が変わります。小は正味価値のみ、中は許容度と正味価値、大と重大は全四軸です。重大では情報不足の場合すべて保留になります。",
  help_disclaimer: "結論は参考情報です。健康・法律・高額な金銭が関わる決定は、専門家の意見を優先してください。",
  motto: "先ず勝つべからざるを為して、以て敵の勝つべきを待つ。",
  lbl_q: "議案 / PROPOSAL",
  ph_q: "例：新しいパソコンに買い替えるべきか",
  lbl_bf: "情報 / BRIEFING（任意）",
  ph_ctx: "背景・懸念と、使える予算の目安を書いてください",
  lbl_scale: "決定の規模 / SCALE",
  btn_go: "審議",
  fig_aria: "四軸審議図",
  det_sum: "審議詳細 / DETAIL",
  hist_h: "審議記録",
  dims: {
    tolerance: ["許容度", "致命傷になり得るか？取り消せるか？"],
    objective: ["目標", "最適化すべき唯一の目標は？何が制約に過ぎないか？"],
    options: ["選択肢", "やる・やらない以外に、どんな手があるか？"],
    net_value: ["正味価値", "確率×リターン−総コスト、最も高いのはどれか？"],
  },
  sizes: { small: "小", medium: "中", large: "大", critical: "重大" },
  txt: { idle: "待機", skip: "略", busy: "審議", pass: "承認", conditional: "条件", veto: "否決", hold: "保留", alt: "改案", err: "途絶", abort: "中止" },
  out: { idle: "待機", busy: "審議", go: "可決", trial: "試行", alt: "改案", no: "否決", wait: "保留", err: "不成立" },
  busyword: "審議中",
  defname: { o1: "原案", o2: "やらない", o3: "延期", o4: "規模縮小" },
  L: { none: "なし", possible: "あり得る", likely: "高い", reversible: "取り消し可", costly: "取り消しに損失あり", irreversible: "取り消し不可", low: "低", high: "高" },
  models: { auto: "自動（規模に応じて）", quick: "高速", default: "標準", complex: "高性能", key: "ツール設定のモデル" },
  roles: { intake: "情報整理", scribe: "書記" },
  set_layout: "レイアウト / LAYOUT",
  lay_A: "A · 四象限",
  lay_B: "B · 斜行フロー",
  set_model: "モデル / MODEL",
  set_lang: "言語 / LANGUAGE",
  lang_auto: "ブラウザに従う",
  set_note: "自動：情報整理と書記は高速、四軸は標準、重大規模の四軸は高性能を使います。クラスはツール設定で有効なプロバイダーのモデルに換算されます。設定はこのブラウザに保存されます。",
  skipped: "この規模では省略",
  aborted: "前段で否決されたため、この軸は審議しません。",
  lost: "通信途絶",
  k_ruin: "致命リスク",
  k_rev: "可逆性",
  k_cost: "コスト水準",
  k_worst: "最悪の事態",
  k_safe: "安全規模",
  k_obj: "唯一の目標",
  t_cons: "CONSTRAINTS / 制約",
  t_dem: "DEMOTED / 格下げ",
  infeasible: "実行不可：",
  k_prob: "確率：",
  k_pay: "リターン：",
  k_c: "コスト：",
  k_opp: "機会費用：",
  down_b: "損失に上限あり",
  down_u: "損失に底なし",
  up_h: "上振れ大",
  up_c: "上振れ限定",
  t_cond: "CONDITIONS / 実行条件",
  t_unk: "UNKNOWNS / 情報不足",
  assume: "前提 {0} 件",
  safe_pre: "規模上限：",
  act: {
    bad: "保留：{0}の出力形式が不正で、実行ルールを適用できません",
    ruin: "却下：致命的な損失のリスクがあり、安全な規模まで縮小できない",
    obj: "却下：議案が本当の目標に資さない",
    hold: "保留：重要な情報が欠けており、結論が覆る可能性がある",
    hold_critical: "保留：重大な決定のため、情報がそろうまで決めない",
    opt: "却下：原案が明示された必須条件に反する",
    o2: "却下：「やらない」の正味価値が最も高い",
    o3: "却下：今は行わず、延期して再審議",
    alt: "変更：{0}",
    go: "すぐ実行",
    trial: "まず小さく試してから決める",
    costly: "実行（取り消し時の損失に注意）",
    irr_small: "保留：取り消せない決定は小・中規模で審議すべきではない",
    irr: "実行：取り消し不可だが全四軸を審議済み",
  },
  note: {
    small: "小さな決定は正味価値のみを審議し、取り消し可・低コストとみなします。そうでない場合は「中」以上で再審議してください。",
    go: "取り消し可能で低コスト。これ以上迷う必要はありません。",
    trial: "取り消せるがコストが高い：最小の負担で検証してから、本格的に投じるか決めます。",
    costly: "取り消せるが損失が出ます。その損失を受け入れられるか確認してから実行してください。",
    irr_small: "「大」または「重大」で再審議し、目標と選択肢の二軸を加えてください。",
    irr: "取り消せないが致命的ではなく、四軸すべてが通過しました。",
  },
  bad_fields: "認識できない項目：{0}。再審議するか、設定でより高性能なモデルを選んでください。",
  l_warn: "出力が不規則（補正済みまたは認識不可）：{0}",
  h_defer: "DEFER // 次の条件で再審議",
  v_err: "通信が途絶えた軸があり、採決は不成立です。もう一度提出してください。",
  ruled: "判定：",
  h_watch: "WATCH // 次の場合は再審議",
  h_sel: "SELECTED // 採用案",
  h_cond: "CONDITIONS // 実行前に満たすこと",
  fold: "原案の実行条件 {0} 件（後で原案どおり実行する場合のみ）",
  h_block: "BLOCKED // ここで止まっている",
  sup_lbl: "情報を補足",
  sup_ph: "上で不足している情報を書いてください",
  re_btn: "情報を補って再審議",
  asn: "各軸がさらに {0} 件の前提を置いています。下の審議詳細を参照してください。",
  sup_empty: "補足する情報を書いてください。",
  sup_tag: "【補足情報】",
  qa: "問：{0} 答：{1}",
  ask_h: "情報補足",
  ask_p: "情報整理で {0} 件の不足が見つかりました。答え次第で結論が変わる可能性があります。分かるものだけ答え、分からなければ空欄で構いません。",
  ask_ph: "分かる範囲で記入",
  ask_go: "回答して審議",
  ask_skip: "スキップして審議",
  detn: "{0} 軸の結果あり。展開すると理由・選択肢・正味価値の順位を確認できます",
  e_key: "決策機には自分の AI API キーが必要です。ツール設定で登録してください。",
  e_badkey: "保存された API キーが無効か期限切れです。ツール設定で更新してください。",
  e_rate: "リクエストが多すぎます。少し待ってから再提出してください",
  e_gen: "通信エラー",
  e_fmt: "応答の形式が不正です",
  go_settings: "ツール設定へ",
  m_noq: "議案が入力されていません。",
  m_intake: "情報を整理中……",
  m_wait: "審議前の確認への回答を待っています……",
  m_re: "情報を再整理中……",
  m_stage: "第 {0}/{1} 段：{2}{3}を審議中……",
  par: "（並列）",
  sep: "・",
  list_sep: "；",
  m_scribe: "書記が結論をまとめています……",
  m_ifail: "情報整理に失敗：",
  l_accept: "議案受理 · 規模 {0} · {1} 軸 · {2} 段",
  l_istart: "情報整理開始",
  l_idone: "事実 {0} 件 · 不足 {1} 件 · 質問 {2} 件",
  l_wait: "オペレーターの回答待ち",
  l_got: "補足情報 {0} 件を受領、再整理",
  l_skip: "質問をスキップ",
  l_fail: "失敗：",
  l_abort: "中止",
  l_start: "{0}の審議開始",
  l_veto: "許容度で否決、以降の審議を中止",
  l_lost: "通信途絶：",
  l_rule: "判定：{0} · {1}",
  l_sok: "決議書完成",
  l_sng: "未完了、判定原文を表示",
  l_end: "審議終了 · 所要 {0}",
  l_model: "モデル：",
  c_next: "NEXT ACTION / 次の一手",
  copy: "コピー",
  copied: "コピー済み",
  hist_clear: "記録を消去",
};

const en: DmStrings = {
  tbar: "DELIBERATING",
  help_aria: "What is this?",
  set_aria: "Settings",
  help_intro: "This tool runs a decision through four axes in order:",
  help_dims: {
    tolerance: "whether it risks ruin, and whether it can be undone",
    objective: "the single goal to optimize, and its constraints",
    options: "the set of workable courses of action",
    net_value: "payoff versus cost for each option",
  },
  help_intake: "Before review, the input is organized into facts; if key information is missing, questions are asked first.",
  help_rules: "The verdict is compiled by fixed rules into one of five outcomes: Go, Trial, Shift, No, Hold.",
  help_scale: "Scale sets which axes run: Small runs Net value; Medium runs Tolerance and Net value; Large and Critical run all four, and Critical holds whenever information is missing.",
  help_disclaimer: "Verdicts are for reference only. For decisions involving health, law or large sums, defer to professional advice.",
  motto: "The good fighters of old first put themselves beyond the possibility of defeat, and then waited for an opportunity of defeating the enemy.",
  lbl_q: "PROPOSAL",
  ph_q: "e.g. Should I buy a new laptop?",
  lbl_bf: "BRIEFING (optional)",
  ph_ctx: "Add background, concerns, and roughly what you can spend",
  lbl_scale: "SCALE",
  btn_go: "DELIBERATE",
  fig_aria: "Four-axis review diagram",
  det_sum: "DETAIL",
  hist_h: "Log",
  dims: {
    tolerance: ["Tolerance", "Could this knock you out? Can it be undone?"],
    objective: ["Objective", "What is the one thing to optimize? What is merely a constraint?"],
    options: ["Options", "Beyond do or don’t, what else could you do?"],
    net_value: ["Net value", "Probability × payoff − total cost: which is highest?"],
  },
  sizes: { small: "Small", medium: "Medium", large: "Large", critical: "Critical" },
  txt: { idle: "STANDBY", skip: "SKIP", busy: "ACTIVE", pass: "PASS", conditional: "COND.", veto: "VETO", hold: "HOLD", alt: "SHIFT", err: "LOST", abort: "ABORT" },
  out: { idle: "STANDBY", busy: "ACTIVE", go: "GO", trial: "TRIAL", alt: "SHIFT", no: "NO", wait: "HOLD", err: "VOID" },
  busyword: "ACTIVE",
  defname: { o1: "Proposal", o2: "Do nothing", o3: "Postpone", o4: "Scale down" },
  L: { none: "None", possible: "Possible", likely: "Likely", reversible: "Reversible", costly: "Reversible at a cost", irreversible: "Irreversible", low: "Low", high: "High" },
  models: { auto: "Auto (by scale)", quick: "Fast tier", default: "Standard tier", complex: "Strong tier", key: "Model from tool settings" },
  roles: { intake: "Intake", scribe: "Scribe" },
  set_layout: "LAYOUT",
  lay_A: "A · Quadrants",
  lay_B: "B · Diagonal flow",
  set_model: "MODEL",
  set_lang: "LANGUAGE",
  lang_auto: "Browser",
  set_note: "Auto uses the fast tier for intake and the scribe, standard for the four axes, and strong for the axes at Critical scale. Tiers map to models of the provider active in tool settings. Settings are saved in this browser.",
  skipped: "Skipped at this scale",
  aborted: "Vetoed upstream; this axis was not reviewed.",
  lost: "LINK LOST",
  k_ruin: "Ruin risk",
  k_rev: "Reversibility",
  k_cost: "Cost level",
  k_worst: "Worst case",
  k_safe: "Safe scale",
  k_obj: "Objective",
  t_cons: "CONSTRAINTS",
  t_dem: "DEMOTED",
  infeasible: "Infeasible: ",
  k_prob: "Probability: ",
  k_pay: "Payoff: ",
  k_c: "Cost: ",
  k_opp: "Opportunity cost: ",
  down_b: "Bounded downside",
  down_u: "Unbounded downside",
  up_h: "High upside",
  up_c: "Capped upside",
  t_cond: "CONDITIONS",
  t_unk: "UNKNOWNS",
  assume: "{0} assumptions",
  safe_pre: "Scale cap: ",
  act: {
    bad: "Held: {0} returned malformed output; rules cannot be applied",
    ruin: "Rejected: risk of ruin that cannot be scaled down to safety",
    obj: "Rejected: the proposal does not serve the real objective",
    hold: "Held: key information is missing and could flip the verdict",
    hold_critical: "Held: a critical decision is not made until the facts are in",
    opt: "Rejected: the proposal breaks a requirement you stated",
    o2: "Rejected: doing nothing has the highest net value",
    o3: "Rejected for now: postpone and revisit",
    alt: "Switch to: {0}",
    go: "Do it now",
    trial: "Try it small first, then decide",
    costly: "Go ahead, mind the cost of undoing",
    irr_small: "Held: irreversible decisions should not be reviewed at Small or Medium",
    irr: "Go: irreversible, but all four axes reviewed",
  },
  note: {
    small: "Small decisions only check net value and assume it is reversible and cheap. If not, re-run at Medium or above.",
    go: "Reversible and cheap; no need to deliberate further.",
    trial: "Reversible but costly: validate at minimum cost before committing fully.",
    costly: "Reversible with losses; make sure you can accept them before acting.",
    irr_small: "Re-run at Large or Critical to add the Objective and Options axes.",
    irr: "Irreversible but not ruinous, and all four axes passed.",
  },
  bad_fields: "Unrecognized fields: {0}. Re-run, or pick a stronger model in Settings.",
  l_warn: "Irregular output (corrected or unrecognized): {0}",
  h_defer: "DEFER // Revisit when",
  v_err: "An axis lost connection; the vote is void. Please submit again.",
  ruled: "Ruling: ",
  h_watch: "WATCH // Re-run if any of these happen",
  h_sel: "SELECTED // Chosen option",
  h_cond: "CONDITIONS // Meet these before acting",
  fold: "{0} conditions for the original proposal (only if you later go ahead with it)",
  h_block: "BLOCKED // Stuck here",
  sup_lbl: "Add information",
  sup_ph: "Write the missing information here",
  re_btn: "Add info and re-run",
  asn: "The axes made {0} further assumptions; see DETAIL below.",
  sup_empty: "Write the information to add first.",
  sup_tag: "[Additional info]",
  qa: "Q: {0} A: {1}",
  ask_h: "Additional intel",
  ask_p: "Intake found {0} gaps whose answers could flip the verdict. Answer what you can; leave the rest blank.",
  ask_ph: "Answer if you know",
  ask_go: "Answer and deliberate",
  ask_skip: "Skip and deliberate",
  detn: "{0} axes reported; expand for reasons, options and net-value ranking",
  e_key: "The decision machine needs your own AI API key. Add one in tool settings first.",
  e_badkey: "The saved API key is invalid or expired. Update it in tool settings.",
  e_rate: "Too many requests; try again shortly",
  e_gen: "Connection error",
  e_fmt: "Malformed response",
  go_settings: "Open tool settings",
  m_noq: "No proposal entered.",
  m_intake: "Organizing the briefing…",
  m_wait: "Waiting for your answers…",
  m_re: "Re-organizing the briefing…",
  m_stage: "Stage {0}/{1}: reviewing {2}{3}…",
  par: " in parallel",
  sep: " & ",
  list_sep: "; ",
  m_scribe: "Scribe is writing the verdict…",
  m_ifail: "Intake failed: ",
  l_accept: "Proposal accepted · scale {0} · {1} axes · {2} stages",
  l_istart: "Intake started",
  l_idone: "{0} facts · {1} gaps · {2} questions",
  l_wait: "Awaiting operator answers",
  l_got: "Received {0} answers, re-organizing",
  l_skip: "Questions skipped",
  l_fail: "Failed: ",
  l_abort: "Aborted",
  l_start: "{0} review started",
  l_veto: "Tolerance vetoed; remaining review aborted",
  l_lost: "Link lost: ",
  l_rule: "Ruling: {0} · {1}",
  l_sok: "Verdict written",
  l_sng: "Not completed; showing raw ruling",
  l_end: "Deliberation complete · {0}",
  l_model: "Model: ",
  c_next: "NEXT ACTION",
  copy: "Copy",
  copied: "Copied",
  hist_clear: "Clear log",
};

export const DM_STRINGS: Record<Lang, DmStrings> = { zh, ja, en };

/** 第二条题记：《箴言》15:22 英王钦定本原文，三语共用 */
export const MOTTO_KJV = "Without counsel purposes are disappointed: but in the multitude of counsellors they are established.";

export function fmt(template: string, ...args: (string | number)[]): string {
  return template.replace(/\{(\d)\}/g, (_m, i: string) => String(args[Number(i)] ?? ""));
}
