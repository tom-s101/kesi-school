import { useMemo, useState } from "react";
import { computeGrade } from "../lib/grading";
import { ArrowRight } from "lucide-react";

const initial = {
  ww: { raw: 45, hps: 50 },
  pt: { raw: 27, hps: 30 },
  ex: { st1: { raw: 17, hps: 20 }, st2: { raw: 18, hps: 20 }, te: { raw: 36, hps: 40 } },
};

function NumField({ label, value, onChange, max }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold text-ink-faint uppercase tracking-wide">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-[15px] font-mono text-ink focus:border-moss-400 focus:bg-white transition-colors"
      />
    </label>
  );
}

export default function GradeCalculatorDemo() {
  const [scores, setScores] = useState(initial);
  const result = useMemo(() => computeGrade(scores, "clusterA"), [scores]);

  const set = (path, val) => {
    setScores((prev) => {
      const next = structuredClone(prev);
      if (path[0] === "ex") next.ex[path[1]][path[2]] = val;
      else next[path[0]][path[1]] = val;
      return next;
    });
  };

  return (
    <div className="rounded-2xl border border-line bg-white shadow-lift p-5 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="text-[12px] font-semibold text-moss-600 uppercase tracking-wide">Try it — Mathematics, Quarter 1</div>
          <div className="text-ink font-display text-[19px] font-semibold">A learner's grade, computed live</div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        <NumField label="Written Work (raw)" value={scores.ww.raw} onChange={(v) => set(["ww", "raw"], v)} />
        <NumField label="Performance Task (raw)" value={scores.pt.raw} onChange={(v) => set(["pt", "raw"], v)} />
        <NumField label="Summative Tests (raw)" value={scores.ex.st1.raw} onChange={(v) => set(["ex", "st1", "raw"], v)} />
        <NumField label="Term Exam (raw)" value={scores.ex.te.raw} onChange={(v) => set(["ex", "te", "raw"], v)} />
      </div>

      <div className="flex items-center gap-2 text-[11px] text-ink-faint mb-4">
        <span>Written Work 20%</span><span>·</span><span>Performance Tasks 50%</span><span>·</span><span>Examinations 30%</span>
        <span className="ml-auto italic">DepEd Order 015, s. 2026</span>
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
          }`}>
            {result.descriptor.label}
          </span>
          <span className="text-[11px] text-ink-faint mt-1">{result.descriptor.tag}</span>
        </div>
      </div>
      <p className="text-[12.5px] text-ink-faint mt-3 leading-relaxed">
        This is the same computation a teacher's Written Work, Performance Task, and Exam entries trigger
        automatically inside the portal — no calculator, no transmutation table to look up by hand.
      </p>
    </div>
  );
}
