import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate, Link, useSearchParams } from "react-router-dom";
import { ChevronDown, FileText, Info, Inbox, Search } from "lucide-react";
import AppShell from "../components/AppShell";
import AutosaveStatus from "../components/AutosaveStatus";
import { useAuth } from "../context/AuthContext";
import { useAutosave } from "../lib/useAutosave";
import { getSections, getStudentsForSection, getSubjects, getScoresForSection, setScore, getRatingsForSection, setRating } from "../lib/api";
import { computeGrade, gradingModeFor, DESCRIPTIVE_SCALE_G1_3 } from "../lib/grading";
import { teacherNav } from "../lib/nav";

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"];

const emptyFields = () => ({
  ww_raw: 0, ww_hps: 50, pt_raw: 0, pt_hps: 30,
  ex_st1_raw: 0, ex_st1_hps: 20, ex_st2_raw: 0, ex_st2_hps: 20, ex_te_raw: 0, ex_te_hps: 40,
});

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

function MiniInput({ value, onChange, width = "w-14" }) {
  return (
    <input
      type="number" inputMode="numeric" min={0} value={value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`${width} rounded-lg border border-line bg-paper px-2 py-1.5 text-[14px] font-mono text-ink text-center focus:border-moss-400 focus:bg-white`}
    />
  );
}

function toneClasses(tone) {
  if (tone === "moss") return "bg-moss-100 text-moss-700";
  if (tone === "brass") return "bg-brass-100 text-brass-700";
  return "bg-rose-50 text-rose-500";
}

export default function Grades() {
  const { sectionId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [sections, setSections] = useState(null);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState(null);
  const [fields, setFields] = useState({});
  const [ratingCodes, setRatingCodes] = useState({});
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const fieldsRef = useState({ current: {} })[0]; fieldsRef.current = fields;
  const ratingsRef = useState({ current: {} })[0]; ratingsRef.current = ratingCodes;

  const section = (sections || []).find((s) => s.id === sectionId);
  const mode = section ? gradingModeFor(section.grade_level) : "numerical";
  const isDescriptive = mode === "descriptive" || mode === "descriptive-k";
  const subjectId = params.get("subject") || subjects[0]?.id || "math";
  const subject = subjects.find((s) => s.id === subjectId) || subjects[0];
  const quarter = QUARTERS.includes(params.get("q")) ? params.get("q") : "Q1";

  const { status, markDirty, reset } = useAutosave(async (enrollmentIds) => {
    if (isDescriptive) {
      await Promise.all(enrollmentIds.map((id) =>
        setRating({ enrollmentId: id, subjectId: subject.id, quarter, code: ratingsRef.current[id] || "B", updatedBy: profile.id })
      ));
    } else {
      await Promise.all(enrollmentIds.map((id) =>
        setScore({ enrollmentId: id, subjectId: subject.id, quarter, fields: fieldsRef.current[id] || emptyFields(), updatedBy: profile.id })
      ));
    }
  });

  useEffect(() => {
    Promise.all([getSections(), getSubjects()]).then(([secs, subs]) => {
      setSections(secs);
      setSubjects(subs);
      if (!sectionId && secs.length) navigate(`/teacher/grades/${secs[0].id}`, { replace: true });
    }).catch((err) => setError(err.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sectionId || !subject) return;
    let cancelled = false;
    setStudents(null);
    reset();
    (async () => {
      try {
        const roster = await getStudentsForSection(sectionId);
        if (cancelled) return;
        setStudents(roster);
        if (isDescriptive) {
          const existing = await getRatingsForSection(sectionId, subject.id, quarter);
          if (cancelled) return;
          setRatingCodes(Object.fromEntries(roster.map((s) => [s.enrollmentId, existing[s.enrollmentId] || "B"])));
        } else {
          const existing = await getScoresForSection(sectionId, subject.id, quarter);
          if (cancelled) return;
          setFields(Object.fromEntries(roster.map((s) => [s.enrollmentId, existing[s.enrollmentId] || emptyFields()])));
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, [sectionId, subject?.id, quarter, isDescriptive]); // eslint-disable-line react-hooks/exhaustive-deps

  const setField = (enrollmentId, key, val) => {
    setFields((prev) => ({ ...prev, [enrollmentId]: { ...(prev[enrollmentId] || emptyFields()), [key]: val } }));
    markDirty(enrollmentId);
  };

  const setRatingCode = (enrollmentId, code) => {
    setRatingCodes((r) => ({ ...r, [enrollmentId]: code }));
    markDirty(enrollmentId);
  };

  const results = useMemo(() => {
    if (isDescriptive || !students) return {};
    const out = {};
    for (const s of students) {
      const f = fields[s.enrollmentId];
      out[s.enrollmentId] = f ? computeGrade(toScoreShape(f), subject?.cluster) : null;
    }
    return out;
  }, [fields, students, subject, isDescriptive]);

  const filteredStudents = useMemo(() => {
    if (!students) return [];
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => s.full_name.toLowerCase().includes(q));
  }, [students, search]);

  const goTo = (nextSectionId, nextSubjectId, nextQuarter) => {
    const qs = new URLSearchParams({ subject: nextSubjectId ?? subjectId, q: nextQuarter ?? quarter });
    navigate(`/teacher/grades/${nextSectionId ?? sectionId}?${qs}`);
  };

  if (sections && sections.length === 0) {
    return (
      <AppShell nav={teacherNav()} subtitle="SY 2026–2027" title="Grades" roleLabel={profile?.full_name} schoolLabel={profile?.schools?.name}>
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <Inbox size={28} className="text-ink-faint mx-auto mb-3" />
          <div className="font-display text-[17px] font-semibold text-ink">No sections assigned yet</div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      nav={teacherNav(sectionId)}
      subtitle={`SY 2026–2027 · ${quarter}`}
      title="Grades"
      roleLabel={profile?.full_name}
      schoolLabel={section?.schools?.name || profile?.schools?.name}
      actions={<AutosaveStatus status={status} />}
    >
      {error && <div className="rounded-xl bg-rose-50 border border-rose-500/20 px-4 py-3 text-[13.5px] text-rose-500 mb-5">{error}</div>}

      <div className="flex flex-wrap gap-3 mb-5">
        {sections && sections.length > 1 && (
          <div className="relative">
            <select value={sectionId || ""} onChange={(e) => goTo(e.target.value)}
              className="appearance-none rounded-xl border border-line bg-white pl-3.5 pr-9 py-2.5 text-[14.5px] font-medium text-ink focus:border-moss-400">
              {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
          </div>
        )}

        <div className="relative">
          <select value={quarter} onChange={(e) => goTo(undefined, undefined, e.target.value)}
            className="appearance-none rounded-xl border border-line bg-white pl-3.5 pr-9 py-2.5 text-[14.5px] font-medium text-ink focus:border-moss-400">
            {QUARTERS.map((q) => <option key={q} value={q}>{q}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
        </div>

        {!isDescriptive && subjects.length > 0 && (
          <div className="relative">
            <select value={subjectId} onChange={(e) => setParams({ subject: e.target.value, q: quarter })}
              className="appearance-none rounded-xl border border-line bg-white pl-3.5 pr-9 py-2.5 text-[14.5px] font-medium text-ink focus:border-moss-400">
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
          </div>
        )}

        {students && students.length > 4 && (
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search learner…"
              className="w-full rounded-xl border border-line bg-white pl-9 pr-3 py-2.5 text-[14px] text-ink focus:border-moss-400" />
          </div>
        )}
      </div>

      {section && isDescriptive && (
        <div className="flex items-start gap-2.5 rounded-xl bg-brass-50 border border-brass-200 px-4 py-3 mb-5 text-[13px] text-brass-700">
          <Info size={16} className="shrink-0 mt-0.5" />
          <span>Grade {section.grade_level} is on descriptive grading under DepEd Order No. 015, s. 2026 — rate demonstrated competency instead of entering numeric scores.</span>
        </div>
      )}

      {!students ? (
        <div className="text-ink-faint text-[14px] py-10 text-center">Loading…</div>
      ) : students.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-[14px] text-ink-soft">No learners enrolled in this section yet.</div>
      ) : filteredStudents.length === 0 ? (
        <div className="text-center text-[13.5px] text-ink-faint py-8">No learner matches "{search}".</div>
      ) : isDescriptive ? (
        <div className="rounded-2xl border border-line bg-white overflow-hidden divide-y divide-line">
          {filteredStudents.map((s) => (
            <div key={s.enrollmentId} className="flex flex-col sm:flex-row sm:items-center gap-3 px-4 sm:px-5 py-4">
              <div className="min-w-0 flex-1">
                <div className="text-[14.5px] font-medium text-ink">{s.full_name}</div>
                <div className="text-[12px] text-ink-faint font-mono">{s.lrn}</div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DESCRIPTIVE_SCALE_G1_3.map((d) => (
                  <button key={d.code} onClick={() => setRatingCode(s.enrollmentId, d.code)}
                    className={`rounded-lg px-2.5 py-1.5 text-[12.5px] font-semibold transition-colors ${ratingCodes[s.enrollmentId] === d.code ? toneClasses(d.tone) : "bg-paper-sunk text-ink-faint hover:bg-paper"}`}
                    title={d.tag}>
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 text-[12px] text-ink-faint mb-3">
            <span className="font-semibold text-ink-soft">Weights for {subject?.name}:</span>
            {subject?.cluster === "clusterA" ? "Written Work 20% · Performance Tasks 50% · Examinations 30%" : "Written Work 20% · Performance Tasks 60% · Examinations 20%"}
          </div>
          <div className="rounded-2xl border border-line bg-white overflow-hidden divide-y divide-line">
            {filteredStudents.map((s) => {
              const f = fields[s.enrollmentId] || emptyFields();
              const r = results[s.enrollmentId];
              return (
                <div key={s.enrollmentId} className="px-4 sm:px-5 py-4">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div className="min-w-0">
                      <div className="text-[14.5px] font-medium text-ink truncate">{s.full_name}</div>
                      <div className="text-[12px] text-ink-faint font-mono">{s.lrn}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {r && (
                        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[12.5px] font-semibold ${toneClasses(r.descriptor.tone)}`}>
                          {r.termGrade} · {r.descriptor.label}
                        </span>
                      )}
                      <Link to={`/teacher/student/${s.id}`} className="text-ink-faint hover:text-moss-600" title="View report card">
                        <FileText size={17} />
                      </Link>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-x-5 gap-y-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-ink-faint w-8">WW</span>
                      <MiniInput value={f.ww_raw} onChange={(v) => setField(s.enrollmentId, "ww_raw", v)} />
                      <span className="text-[11px] text-ink-faint">/{f.ww_hps}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-ink-faint w-8">PT</span>
                      <MiniInput value={f.pt_raw} onChange={(v) => setField(s.enrollmentId, "pt_raw", v)} />
                      <span className="text-[11px] text-ink-faint">/{f.pt_hps}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-ink-faint w-10">ST1</span>
                      <MiniInput value={f.ex_st1_raw} onChange={(v) => setField(s.enrollmentId, "ex_st1_raw", v)} width="w-12" />
                      <span className="text-[11px] text-ink-faint">/{f.ex_st1_hps}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-ink-faint w-10">ST2</span>
                      <MiniInput value={f.ex_st2_raw} onChange={(v) => setField(s.enrollmentId, "ex_st2_raw", v)} width="w-12" />
                      <span className="text-[11px] text-ink-faint">/{f.ex_st2_hps}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-ink-faint w-8">TE</span>
                      <MiniInput value={f.ex_te_raw} onChange={(v) => setField(s.enrollmentId, "ex_te_raw", v)} />
                      <span className="text-[11px] text-ink-faint">/{f.ex_te_hps}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </AppShell>
  );
}
