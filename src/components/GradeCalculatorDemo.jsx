import { useMemo, useState } from "react";
import { computeGrade } from "../lib/grading";
import { ArrowRight } from "lucide-react";

const initial = {
  ww: { raw: 9, hps: 10 },
  pt: { raw: 3, hps: 3 },
  ex: { te: { raw: 80, hps: 100 } },
};

function NumField({ label, value, onChange, max }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold text-ink-faint uppercase tracking-wide">{label}</span>
      <input type="number" inputMode="decimal" min={0} max={max} value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[15px] font-mono text-ink focus:border-moss-400 focus:bg-white transition-colors" />
    </label>
  );
}

export default function GradeCalculatorDemo() {
  const [scores, setScores] = useState(initial);
  const result = useMemo(() => computeGrade(scores, "clusterA"), [scores]);

  return (
    <div className="rounded-2xl border border-line bg-white shadow-lift p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[12px] font-semibold text-moss-600 uppercase tracking-wide">Try it — Mathematics, Quarter 1</div>
          <div className="text-ink font-display text-[19px] font-semibold">A learner's grade, computed live</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <NumField label="Quizzes & Vocab (raw)" value={scores.ww.raw} onChange={(v) => setScores((p) => ({ ...p, ww: { ...p.ww, raw: v } }))} />
        <NumField label="Homework & Participation (raw)" value={scores.pt.raw} onChange={(v) => setScores((p) => ({ ...p, pt: { ...p.pt, raw: v } }))} />
        <NumField label="Exam (raw)" value={scores.ex.te.raw} onChange={(v) => setScores((p) => ({ ...p, ex: { te: { ...p.ex.te, raw: v } } }))} />
      </div>

      <div className="flex items-center gap-2 text-[11px] text-ink-faint mb-4">
        <span>Quizzes &amp; Vocabulary 12%</span><span>·</span>
        <span>Homework &amp; Participation 3%</span><span>·</span>
        <span>Exams 85%</span>
      </div>

      <div className="flex flex-wrap items-center gap-3 sm:gap-4 rounded-xl bg-paper-sunk px-4 py-4">
        <div className="flex flex-col">
          <span className="text-[11px] text-ink-faint uppercase tracking-wide">Initial grade</span>
          <span className="font-mono text-lg text-ink-soft">{result.initialGrade.toFixed(1)}</span>
        </div>
        <ArrowRight size={16} className="text-ink-faint hidden sm:block" />
        <div className="flex flex-col">
          <span className="text-[11px] text-ink-faint uppercase tracking-wide">Term grade</span>
          <span className="font-display text-3xl font-semibold text-ink">{result.termGrade}</span>
        </div>
        <div className="ml-auto flex flex-col items-end">
          <span className={`inline-flex items-center rounded-full px-3 py-1 text-[12px] font-semibold ${
            result.descriptor.tone === "moss" ? "bg-moss-100 text-moss-700" :
            result.descriptor.tone === "brass" ? "bg-brass-100 text-brass-700" : "bg-rose-50 text-rose-500"
          }`}>{result.descriptor.label}</span>
          <span className="text-[11px] text-ink-faint mt-1">{result.descriptor.tag}</span>
        </div>
      </div>
      <p className="text-[12.5px] text-ink-faint mt-3 leading-relaxed">
        Quizzes &amp; Vocabulary (12%) + Homework &amp; Participation (3%) + Exam (85%) — computed automatically from the scores a teacher enters.
      </p>
    </div>
  );
}
