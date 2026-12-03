"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { fmt, type DmStrings } from "@/lib/decision-machine/i18n";
import { bigFont, CUT_CORNERS, FONT_MONO } from "./visual";

type AskModalProps = {
  questions: string[];
  t: DmStrings;
  en: boolean;
  onDone: (answers: string[]) => void;
};

/** 开审前的情报问询弹窗 */
export default function AskModal({ questions, t, en, onDone }: AskModalProps) {
  const reduce = useReducedMotion();
  const [answers, setAnswers] = useState<string[]>(() => questions.map(() => ""));
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const last = document.activeElement as HTMLElement | null;
    const timer = setTimeout(() => boxRef.current?.querySelector("input")?.focus(), 60);
    return () => {
      clearTimeout(timer);
      last?.focus?.({ preventScroll: true });
    };
  }, []);

  const submit = () => {
    onDone(questions.flatMap((q, i) => (answers[i].trim() ? [fmt(t.qa, q, answers[i].trim())] : [])));
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (e.key === "Enter" && target.tagName === "INPUT" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      submit();
    }
    if (e.key === "Tab" && boxRef.current) {
      const focusables = [...boxRef.current.querySelectorAll<HTMLElement>("input,button")];
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-center p-4 backdrop-blur-[2px]"
      style={{ background: "var(--dm-modal)" }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dm-askt"
      onKeyDown={onKeyDown}
    >
      <motion.div
        ref={boxRef}
        className="max-h-[calc(100vh-32px)] w-full max-w-[640px] overflow-auto border-2 px-[22px] pb-5 pt-[22px]"
        style={{ borderColor: "var(--dm-warn)", background: "var(--dm-pop)" }}
        initial={reduce ? false : { opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
      >
        <span className="text-xs tracking-[0.15em]" style={{ color: "var(--dm-warn)", fontFamily: FONT_MONO }}>
          INTAKE // {questions.length} GAP{questions.length > 1 ? "S" : ""}
        </span>
        <h3 id="dm-askt" className="mb-1.5 mt-1 text-[28px] font-extrabold" style={{ color: "var(--dm-warn)", fontFamily: bigFont(en) }}>
          {t.ask_h}
        </h3>
        <p className="mb-1 text-[15px]" style={{ color: "var(--dm-ink)" }}>
          {fmt(t.ask_p, questions.length)}
        </p>
        <ul className="mt-2.5 grid list-none gap-2.5 p-0">
          {questions.map((q, i) => (
            <li key={i} className="border-l-4 px-3.5 py-3" style={{ borderColor: "var(--dm-warn)", background: "var(--dm-deep)" }}>
              <div className="grid w-full gap-1.5">
                <label htmlFor={`dm-iq${i}`} className="text-[15px]" style={{ color: "var(--dm-txt)" }}>
                  {q}
                </label>
                <input
                  id={`dm-iq${i}`}
                  type="text"
                  value={answers[i]}
                  onChange={(e) => setAnswers((prev) => prev.map((a, j) => (j === i ? e.target.value : a)))}
                  placeholder={t.ask_ph}
                  className="w-full rounded-none border px-3.5 py-3 text-base"
                  style={{ borderColor: "var(--dm-hi)", background: "var(--dm-shade)", color: "var(--dm-txt)" }}
                />
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-[18px] flex flex-wrap gap-3">
          <button
            type="button"
            onClick={submit}
            className="min-h-[54px] flex-[1_1_220px] px-7 text-lg font-extrabold"
            style={{ background: "var(--dm-warn)", color: "var(--dm-black)", clipPath: CUT_CORNERS, fontFamily: bigFont(en) }}
          >
            {t.ask_go}
          </button>
          <button
            type="button"
            onClick={() => onDone([])}
            className="min-h-[54px] flex-[1_1_220px] border-2 px-7 text-lg font-extrabold"
            style={{ borderColor: "var(--dm-warn)", color: "var(--dm-warn)", fontFamily: bigFont(en) }}
          >
            {t.ask_skip}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
