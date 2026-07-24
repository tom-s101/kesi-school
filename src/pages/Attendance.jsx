import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Check, X, Clock3, ChevronDown, Inbox, CheckCheck, Search, CalendarDays } from "lucide-react";
import AppShell from "../components/AppShell";
import Button from "../components/Button";
import AutosaveStatus from "../components/AutosaveStatus";
import { useAuth } from "../context/AuthContext";
import { useAutosave } from "../lib/useAutosave";
import { getSections, getStudentsForSection, getAttendanceForSection, setAttendance } from "../lib/api";
import { teacherNav } from "../lib/nav";

const STATUS = [
  { key: "present", label: "Present", icon: Check, on: "bg-moss-600 text-white", off: "text-ink-faint" },
  { key: "late", label: "Late", icon: Clock3, on: "bg-brass-500 text-white", off: "text-ink-faint" },
  { key: "absent", label: "Absent", icon: X, on: "bg-rose-500 text-white", off: "text-ink-faint" },
];

const todayISO = () => new Date().toISOString().slice(0, 10);

function dateLabel(iso) {
  const d = new Date(`${iso}T00:00:00`);
  return d.toLocaleDateString("en-PH", { weekday: "long", month: "long", day: "numeric" });
}

export default function Attendance() {
  const { sectionId } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [sections, setSections] = useState(null);
  const [students, setStudents] = useState(null);
  const [marks, setMarks] = useState({});
  const [date, setDate] = useState(todayISO());
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const marksRef = useState({ current: {} })[0];
  marksRef.current = marks;

  const { status, markDirty, flush, reset } = useAutosave(async (enrollmentIds) => {
    await Promise.all(
      enrollmentIds.map((enrollmentId) =>
        setAttendance({ enrollmentId, date, status: marksRef.current[enrollmentId] || "present", markedBy: profile.id })
      )
    );
  });

  useEffect(() => {
    getSections().then((secs) => {
      setSections(secs);
      if (!sectionId && secs.length) navigate(`/teacher/attendance/${secs[0].id}`, { replace: true });
    }).catch((err) => setError(err.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!sectionId) return;
    let cancelled = false;
    setStudents(null);
    reset();
    (async () => {
      try {
        const [roster, existing] = await Promise.all([
          getStudentsForSection(sectionId),
          getAttendanceForSection(sectionId, date),
        ]);
        if (cancelled) return;
        setStudents(roster);
        setMarks(Object.fromEntries(roster.map((s) => [s.enrollmentId, existing[s.enrollmentId] || "present"])));
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, [sectionId, date]); // eslint-disable-line react-hooks/exhaustive-deps

  const section = (sections || []).find((s) => s.id === sectionId);

  const setMark = (enrollmentId, statusValue) => {
    setMarks((m) => ({ ...m, [enrollmentId]: statusValue }));
    markDirty(enrollmentId);
  };

  const markAllPresent = () => {
    if (!students) return;
    setMarks((m) => {
      const next = { ...m };
      for (const s of students) next[s.enrollmentId] = "present";
      return next;
    });
    students.forEach((s) => markDirty(s.enrollmentId));
  };

  const filteredStudents = useMemo(() => {
    if (!students) return [];
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => s.full_name.toLowerCase().includes(q));
  }, [students, search]);

  const counts = Object.values(marks).reduce((acc, s) => ({ ...acc, [s]: (acc[s] || 0) + 1 }), {});

  if (sections && sections.length === 0) {
    return (
      <AppShell nav={teacherNav()} subtitle={dateLabel(date)} title="Daily Attendance" roleLabel={profile?.full_name} schoolLabel={profile?.schools?.name}>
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
      subtitle={`${dateLabel(date)} · Q1`}
      title="Daily Attendance"
      roleLabel={profile?.full_name}
      schoolLabel={section?.schools?.name || profile?.schools?.name}
      actions={<AutosaveStatus status={status} />}
    >
      {error && <div className="rounded-xl bg-rose-50 border border-rose-500/20 px-4 py-3 text-[13.5px] text-rose-500 mb-5">{error}</div>}

      <div className="flex flex-wrap items-center gap-3 mb-5">
        {sections && sections.length > 1 && (
          <div className="relative">
            <select
              value={sectionId || ""}
              onChange={async (e) => { await flush(); navigate(`/teacher/attendance/${e.target.value}`); }}
              className="appearance-none rounded-xl border border-line bg-white pl-3.5 pr-9 py-2.5 text-[14.5px] font-medium text-ink focus:border-moss-400"
            >
              {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
          </div>
        )}

        <div className="relative">
          <CalendarDays size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
          <input
            type="date"
            value={date}
            max={todayISO()}
            onChange={async (e) => { await flush(); setDate(e.target.value); }}
            className="rounded-xl border border-line bg-white pl-9 pr-3 py-2.5 text-[14px] font-medium text-ink focus:border-moss-400"
          />
        </div>

        {students && students.length > 4 && (
          <div className="relative flex-1 min-w-[160px] max-w-xs">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search learner…"
              className="w-full rounded-xl border border-line bg-white pl-9 pr-3 py-2.5 text-[14px] text-ink focus:border-moss-400"
            />
          </div>
        )}

        {students && students.length > 0 && (
          <Button onClick={markAllPresent} variant="ghost" size="sm" icon={CheckCheck}>Mark all present</Button>
        )}
      </div>

      {!students ? (
        <div className="text-ink-faint text-[14px] py-10 text-center">Loading roster…</div>
      ) : students.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center text-[14px] text-ink-soft">
          No learners enrolled in this section yet.
        </div>
      ) : (
        <>
          <div className="flex gap-3 mb-6 text-[13px]">
            <div className="flex items-center gap-1.5 text-moss-700"><span className="w-2 h-2 rounded-full bg-moss-600" /> {counts.present || 0} present</div>
            <div className="flex items-center gap-1.5 text-brass-600"><span className="w-2 h-2 rounded-full bg-brass-500" /> {counts.late || 0} late</div>
            <div className="flex items-center gap-1.5 text-rose-500"><span className="w-2 h-2 rounded-full bg-rose-500" /> {counts.absent || 0} absent</div>
          </div>

          {filteredStudents.length === 0 ? (
            <div className="text-center text-[13.5px] text-ink-faint py-8">No learner matches "{search}".</div>
          ) : (
            <div className="rounded-2xl border border-line bg-white overflow-hidden divide-y divide-line">
              {filteredStudents.map((s) => (
                <div key={s.enrollmentId} className="flex items-center gap-3 px-4 sm:px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-[14.5px] font-medium text-ink truncate">{s.full_name}</div>
                    <div className="text-[12px] text-ink-faint font-mono">{s.lrn}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {STATUS.map((st) => {
                      const active = marks[s.enrollmentId] === st.key;
                      return (
                        <button
                          key={st.key}
                          onClick={() => setMark(s.enrollmentId, st.key)}
                          aria-label={`Mark ${s.full_name} as ${st.label}`}
                          className={`flex items-center justify-center w-11 h-11 sm:w-10 sm:h-10 rounded-full transition-colors ${active ? st.on : `bg-paper-sunk ${st.off} hover:bg-paper`}`}
                        >
                          <st.icon size={18} strokeWidth={2.4} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}
