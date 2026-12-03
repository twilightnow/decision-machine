# 決策機 002 · Decision Machine

> 先为不可胜，以待敌之可胜。  
> *Without counsel purposes are disappointed: but in the multitude of counsellors they are established.*

---

## 简介

**決策機 002** 是一个四维决策审议工具：把一件拿不定的事依次交由**容错、目标、选项、净值**四道闸审议，由固定程序规则 `decide()` 裁定结论，再由书记整理出可执行的一步。界面支持中文、日本語、English 三语切换及两种审议图版式（A 四象限 / B 斜向流程）。

本项目原为个人网站的一个工具，现拆分为可独立运行、无外部后端依赖的开源项目。

### English

**Decision Machine (決策機 002)** is a standalone four-axis decision deliberation tool built with Next.js. It evaluates a proposal through **Tolerance → Objective → Options → Net Value**, compiles the final ruling via deterministic code (`decide()`), and produces a concise actionable summary through a scribe role that cannot override the ruling. Supports Chinese, Japanese, and English in-app, with BYOK (Bring Your Own Key) across four AI providers.

### 日本語

**決策機 002（Decision Machine）** は、迷っている判断を **許容度 → 目標 → 選択肢 → 正味価値** の四つの軸で順に審議し、固定ルール（`decide()`）で結論を裁定する独立稼働型の意思決定ツールです。書記が次の一手を整理しますが、判定を覆すことはできません。アプリ内で中国語・日本語・英語に対応し、BYOK（各自の API キー）で 4 社のモデルを利用できます。

---

## 原理说明

決策機将一次决策拆成四个阶段：**情报整理 → 四维审议 → 程序裁定 → 书记整理**。

### 1. 四维审议（按序推进）

1. **容错（`tolerance`）**：是否存在不可承受的出局风险？能否撤回？成本量级如何？
2. **目标（`objective`）**：唯一要优化的目标是什么？哪些只是约束或伪目标？
3. **选项（`options`）**：除了原方案（`o1`）、不做（`o2`）、推迟（`o3`）、缩小规模（`o4`），还有哪些可行做法（`o5+`）？
4. **净值（`net_value`）**：综合概率、回报、全部成本与机会成本，排序各选项并给出最优项。

### 2. 按规模决定参与维度

| 规模 | 参与维度 | 执行分段（同段并行） | 开审前最多问询 |
| --- | --- | --- | --- |
| 小（`small`） | 净值 | 净值 | 0 |
| 中（`medium`） | 容错、净值 | 容错 → 净值 | 1 |
| 大（`large`） | 全部四维 | 容错 ∥ 目标 → 选项 → 净值 | 1 |
| 关键（`critical`） | 全部四维 | 容错 ∥ 目标 → 选项 → 净值 | 2 |

- 审议前先由情报整理（`intake`）提炼事实与缺口；仅当缺口答案会翻转结论类型时弹窗提问。
- **容错否决时，后续维度立即中止**，不再继续审议。
- 关键规模下，只要存在影响结论的信息不足，一律判为保留。

### 3. 程序裁定 `decide()` 与五类结论

最终结论不由任何单一模型拍板，而是由 `lib/decision-machine/engine.ts` 中的纯函数 `decide()` 按固定顺序逐条判定、命中即止：

1. 关键字段格式异常 → **保留**（写明维度与字段）
2. 容错否决 → **否決**
3. 目标否决 → **否決**
4. 任一维保留 → **保留**
5. 选项否决且原方案仍最优 → **否決**
6. 净值最优为 `o2`「不做」→ **否決**
7. 净值最优为 `o3`「推迟」→ **否決**（附暂缓再议条件）
8. 净值最优为其他替代方案 → **改案**
9. 原方案最优，按容错属性分流：可逆且低成本 → **可決**；可逆/有折损但高成本 → **試行**；有折损且低成本 → **可決**（提示留意撤回成本）；不可逆且按小/中规模审 → **保留**（要求升按大/关键重审）；不可逆且四维全审放行 → **可決**；小规模未审容错 → **可決**。

五类结论：**可決（GO）** / **試行（TRIAL）** / **改案（SHIFT）** / **保留（HOLD）** / **否決（NO）**。

### 4. 书记不得改判

程序裁定完成后，书记（`scribe`）只负责将裁定结果转写为一句标题、简短理由、一个具体下一步和至多两条复议触发信号。**书记无权推翻或软化 `decide()` 的结论**；若书记调用失败，界面直接展示程序裁定原文。

---

## 快速开始

环境要求：Node.js 22+（内置 `node --test --experimental-strip-types`）。

```bash
# 安装依赖
npm install

# 启动本地开发服务器（默认 http://localhost:3000）
npm run dev

# 运行裁定引擎回归测试
npm test

# 代码检查
npm run lint

# 生产构建与运行
npm run build
npm start
```

启动后打开浏览器，点击右上角齿轮图标（**设定 / Settings**），选择服务商并填入你的 API Key 即可开始审议。

---

## BYOK（自带密钥）说明

- 一次完整审议通常需要调用 **5–7 次模型**（情报整理 + 按规模参与的 1–4 个维度 + 书记；若补充回答了问询则会重新整理一次情报）。
- 本项目**只接受用户自带密钥（BYOK）**，不需要也不读取服务端 API Key。密钥仅保存在当前浏览器的 `localStorage` 中，随单次请求发送给本地 API 路由转发至对应模型厂商，**服务端不存储、不记录密钥**。
- 后端使用原生 `fetch` 直连各家官方接口（无第三方 AI SDK 依赖），支持四家服务商：
  - **Anthropic**（Messages API）
  - **OpenAI**（Chat Completions API）
  - **Google Gemini**（`generateContent` API）
  - **DeepSeek**（Chat Completions API）
- 默认开启单 IP 内存限流（40 次 / 分钟）。

---

## 免责声明

- **中文**：结论仅供参考。涉及健康、法律或大额财务的决定，请以专业意见为准。
- **English**: Verdicts are for reference only. For decisions involving health, law, or large sums, defer to professional advice.
- **日本語**：結論は参考情報です。健康・法律・高額な金銭が関わる決定は、専門家の意見を優先してください。

---

## License

[MIT](./LICENSE) © 2026 twilightnow
