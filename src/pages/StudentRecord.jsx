import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import Logo from "../components/Logo";
import Button from "../components/Button";
import { getReportCardData, getSubjects } from "../lib/api";
import { computeGrade, gradingModeFor, DESCRIPTIVE_SCALE_G1_3 } from "../lib/grading";

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];

function toScoreShape(row) {
  return {
    ww: { raw: row.ww_raw, hps: row.ww_hps },
    pt: { raw: row.pt_raw, hps: row.pt_hps },
    ex: {
      st1: { raw: row.ex_st1_raw, hps: row.ex_st1_hps },
      st2: { raw: row.ex_st2_raw, hps: row.ex_st2_hps },
      te: { raw: row.ex_te_raw, hps: row.ex_te_hps },
    },
  };
}

export default function StudentRecord() {
  const { studentId } = useParams();
  const [state, setState] = useState({ loading: true, error: "", data: null, subjects: [] });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [data, subjects] = await Promise.all([getReportCardData(studentId), getSubjects()]);
        if (!cancelled) setState({ loading: false, error: "", data, subjects });
      } catch (err) {
        if (!cancelled) setState({ loading: false, error: err.message, data: null, subjects: [] });
      }
    })();
    return () => { cancelled = true; };
  }, [studentId]);

  if (state.loading) return <div className="min-h-screen flex items-center justify-center text-ink-faint">Loading report card…</div>;
  if (state.error || !state.data) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-6 text-center">
        <p className="text-ink-soft">Couldn't load this learner's record.</p>
        {state.error && <p className="text-[13px] text-ink-faint">{state.error}</p>}
      </div>
    );
  }

  const { enrollment, scores, ratings } = state.data;
  const student = enrollment.students;
  const section = enrollment.sections;
  const mode = gradingModeFor(section.grade_level);
  const isDescriptive = mode === "descriptive" || mode === "descriptive-k";

  // subject -> { Q1: grade|null, Q2: ..., final: number|null }
  const table = state.subjects.map((subj) => {
    const perQuarter = {};
    for (const q of QUARTERS) {
      if (isDescriptive) {
        const rating = ratings.find((r) => r.subject_id === subj.id && r.quarter === q);
        const found = DESCRIPTIVE_SCALE_G1_3.find((d) => d.code === rating?.code);
        perQuarter[q] = found ? found.label : null;
      } else {
        const row = scores.find((r) => r.subject_id === subj.id && r.quarter === q);
        perQuarter[q] = row ? computeGrade(toScoreShape(row), subj.cluster).termGrade : null;
      }
    }
    const numeric = QUARTERS.map((q) => perQuarter[q]).filter((v) => typeof v === "number");
    const final = !isDescriptive && numeric.length ? Math.round(numeric.reduce((a, b) => a + b, 0) / numeric.length) : null;
    return { subj, perQuarter, final };
  });

  const finalsWithGrades = table.filter((t) => typeof t.final === "number");
  const generalAverage = !isDescriptive && finalsWithGrades.length
    ? Math.round(finalsWithGrades.reduce((sum, t) => sum + t.final, 0) / finalsWithGrades.length)
    : null;

  const attCounts = state.data.attendance.reduce((acc, a) => ({ ...acc, [a.status]: (acc[a.status] || 0) + 1 }), {});

  return (
    <div className="min-h-screen bg-paper-sunk py-6 sm:py-10 px-4">
      <div className="max-w-3xl mx-auto mb-5 flex items-center justify-between no-print">
        <Link to={`/teacher/grades/${section.id}`} className="inline-flex items-center gap-1.5 text-[14px] font-medium text-ink-soft hover:text-ink">
          <ArrowLeft size={16} /> Back to grades
        </Link>
        <Button size="sm" icon={Printer} onClick={() => window.print()}>Print</Button>
      </div>

      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-line shadow-soft p-6 sm:p-10 print:shadow-none print:border-0">
        <div className="flex items-center justify-between border-b border-line pb-5 mb-6">
          <Logo size={40} />
          <div className="text-right">
            <div className="text-[12px] font-semibold text-moss-700 uppercase tracking-wide">School Form 9</div>
            <div className="text-[12px] text-ink-faint">Learner's Progress Report Card</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-[13.5px] mb-7">
          <div><div className="text-ink-faint text-[11px] uppercase tracking-wide">Learner's Name</div><div className="text-ink font-medium">{student.full_name}</div></div>
          <div><div className="text-ink-faint text-[11px] uppercase tracking-wide">LRN</div><div className="text-ink font-mono">{student.lrn}</div></div>
          <div><div className="text-ink-faint text-[11px] uppercase tracking-wide">Grade &amp; Section</div><div className="text-ink">{section.name}</div></div>
          <div><div className="text-ink-faint text-[11px] uppercase tracking-wide">School</div><div className="text-ink">{section.schools?.name}</div></div>
          <div><div className="text-ink-faint text-[11px] uppercase tracking-wide">School Year</div><div className="text-ink">{enrollment.school_year}</div></div>
          <div><div className="text-ink-faint text-[11px] uppercase tracking-wide">Parent / Guardian</div><div className="text-ink">{student.guardian_name || "—"}</div></div>
        </div>

        {isDescriptive && (
          <div className="rounded-xl bg-brass-50 border border-brass-200 px-4 py-3 mb-5 text-[13px] text-brass-700">
            Grade {section.grade_level} reports on the descriptive scale under DepEd Order No. 015, s. 2026 — no numeric grades or general average are computed for this level.
          </div>
        )}

        <div className="overflow-x-auto -mx-1 mb-7">
          <table className="w-full text-[13px] border-collapse min-w-[480px]">
            <thead>
              <tr className="border-y border-line bg-paper-sunk print:bg-transparent">
                <th className="text-left font-semibold text-ink-soft py-2 px-2">Learning Area</th>
                {QUARTERS.map((q) => <th key={q} className="text-center font-semibold text-ink-soft py-2 px-2 w-16">{q}</th>)}
                {!isDescriptive && <th className="text-center font-semibold text-ink-soft py-2 px-2 w-20">Final</th>}
              </tr>
            </thead>
            <tbody>
              {table.map((t) => (
                <tr key={t.subj.id} className="border-b border-line">
                  <td className="py-2.5 px-2 text-ink whitespace-nowrap">{t.subj.name}</td>
                  {QUARTERS.map((q) => (
                    <td key={q} className={`py-2.5 px-2 text-center text-ink ${isDescriptive ? "text-[11.5px]" : "font-mono font-semibold"}`}>
                      {t.perQuarter[q] ?? "—"}
                    </td>
                  ))}
                  {!isDescriptive && (
                    <td className="py-2.5 px-2 text-center font-mono font-bold text-moss-700">{t.final ?? "—"}</td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!isDescriptive && (
          <div className="flex items-center justify-between rounded-xl bg-moss-50 border border-moss-200 px-5 py-4 mb-7">
            <span className="text-[13.5px] font-semibold text-moss-700">General Average</span>
            <span className="font-display text-2xl font-semibold text-moss-700">{generalAverage ?? "—"}</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-4 text-center mb-7 text-[13px]">
          <div><div className="text-ink-faint text-[11px] uppercase tracking-wide mb-1">Days present</div><div className="font-mono text-ink text-[15px]">{attCounts.present || 0}</div></div>
          <div><div className="text-ink-faint text-[11px] uppercase tracking-wide mb-1">Days absent</div><div className="font-mono text-ink text-[15px]">{attCounts.absent || 0}</div></div>
          <div><div className="text-ink-faint text-[11px] uppercase tracking-wide mb-1">Times tardy</div><div className="font-mono text-ink text-[15px]">{attCounts.late || 0}</div></div>
        </div>

        <div className="grid grid-cols-2 gap-8 pt-6 border-t border-line text-[12.5px] text-ink-soft">
          <div><div className="h-10" /><div className="border-t border-ink/30 pt-1.5">Class Adviser</div></div>
          <div><div className="h-10" /><div className="border-t border-ink/30 pt-1.5">{section.schools?.name}, School Head</div></div>
        </div>

        <p className="text-[11px] text-ink-faint mt-8 text-center">
          Generated automatically by KESI Portal from quarterly scores entered by the class adviser.
          Pilot document — not an official DepEd record.
        </p>
      </div>
    </div>
  );
}
