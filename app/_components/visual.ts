import type { CoreState, SeatState } from "@/lib/decision-machine/i18n";
import type { VerdictKind } from "@/lib/decision-machine/types";

/** 维度状态色（对应源码 COL） */
export const SEAT_COLOR: Record<SeatState, string> = {
  idle: "var(--dm-dim)",
  skip: "var(--dm-off)",
  busy: "var(--dm-hi)",
  pass: "var(--dm-ok)",
  conditional: "var(--dm-warn)",
  veto: "var(--dm-ng)",
  hold: "var(--dm-warn)",
  alt: "var(--dm-warn)",
  err: "var(--dm-ng)",
  abort: "var(--dm-abort)",
};

/** 决议色：可決 绿、試行 电光青、改案 琥珀、保留 冷灰、否決 骨白配红字 */
export const CORE_COLOR: Record<CoreState, string> = {
  idle: "var(--dm-dim)",
  busy: "var(--dm-hi)",
  go: "var(--dm-ok)",
  trial: "var(--dm-trial)",
  alt: "var(--dm-warn)",
  no: "var(--dm-ng)",
  wait: "var(--dm-hold)",
  err: "var(--dm-ng)",
};

export const KIND_EN: Record<VerdictKind, string> = {
  go: "GO",
  trial: "TRIAL",
  alt: "SHIFT",
  no: "NO",
  wait: "HOLD",
  err: "VOID",
};

export const DONE_STATES: readonly SeatState[] = ["pass", "conditional", "veto", "hold", "err", "alt"];

export const FONT_SERIF = "var(--font-serif)";
export const FONT_MONO = "var(--font-mono)";

/** 大字字体：英文界面用等宽体，中日文用明朝/宋体 */
export const bigFont = (en: boolean) => (en ? FONT_MONO : FONT_SERIF);

/** 估算字宽：全角字符记 1，其余记 0.78 */
export function wlen(word: string): number {
  return [...word].reduce((n, ch) => n + (/[　-鿿＀-￯]/.test(ch) ? 1 : 0.78), 0);
}

export const CUT_CORNERS = "polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px)";
export const CUT_CORNERS_LG = "polygon(20px 0,100% 0,100% calc(100% - 20px),calc(100% - 20px) 100%,0 100%,0 20px)";
export const CUT_CORNERS_IN = "polygon(19px 0,100% 0,100% calc(100% - 19px),calc(100% - 19px) 100%,0 100%,0 19px)";
export const HAZARD = "repeating-linear-gradient(-45deg,var(--dm-hi) 0 14px,var(--dm-black) 14px 28px)";
export const BUSY_STRIPES = "repeating-linear-gradient(-45deg,var(--dm-hi) 0 12px,var(--dm-black) 12px 24px)";
export const HOLD_STRIPES = "repeating-linear-gradient(-45deg,var(--dm-black) 0 10px,var(--dm-warn-deep) 10px 20px)";
