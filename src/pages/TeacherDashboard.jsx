import { useEffect, useState } from "react";
import { Users, ChevronRight, GraduationCap, Inbox } from "lucide-react";
import AppShell from "../components/AppShell";
import Button from "../components/Button";
import Badge from "../components/Badge";
import ExportDataButton from "../components/ExportDataButton";
import { useAuth } from "../context/AuthContext";
import { getSections, getStudentsForSection } from "../lib/api";
import { teacherNav } from "../lib/nav";

export default function TeacherDashboard() {
  const { profile } = useAuth();
  const [sections, setSections] = useState(null);
  const [counts, setCounts] = useState({});
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const secs = await getSections();
        if (cancelled) return;
        setSections(secs);
        const pairs = await Promise.all(
          secs.map(async (s) => [s.id, (await getStudentsForSection(s.id)).length])
        );
        if (!cancelled) setCounts(Object.fromEntries(pairs));
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const totalLearners = Object.values(counts).reduce((a, b) => a + b, 0);
  const firstName = (profile?.full_name || "").split(" ")[0] || "there";

  return (
    <AppShell
      nav={teacherNav()}
      subtitle="SY 2026–2027"
      title={`Magandang araw, ${firstName}!`}
      roleLabel={profile?.full_name || "Teacher"}
      schoolLabel={profile?.schools?.name || "No campus assigned yet"}
      actions={<ExportDataButton scope="my-sections" label="Export my sections" />}
    >
      {error && <div className="rounded-xl bg-rose-50 border border-rose-500/20 px-4 py-3 text-[13.5px] text-rose-500 mb-6">{error}</div>}

      {sections && sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <Inbox size={28} className="text-ink-faint mx-auto mb-3" />
          <div className="font-display text-[17px] font-semibold text-ink">No sections assigned yet</div>
          <p className="text-[13.5px] text-ink-soft mt-1.5 max-w-sm mx-auto">
            Once a school administrator assigns you as adviser of a section, it will show up here
            automatically.
          </p>
        </div>
      ) : (
        <>
          <div className="grid sm:grid-cols-3 gap-4 mb-10">
            <div className="rounded-2xl border border-line bg-white p-5">
              <div className="text-[13px] text-ink-faint mb-1">Your sections</div>
              <div className="font-display text-3xl font-semibold text-ink">{sections ? sections.length : "—"}</div>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5">
              <div className="text-[13px] text-ink-faint mb-1">Learners across sections</div>
              <div className="font-display text-3xl font-semibold text-ink">{sections ? totalLearners : "—"}</div>
            </div>
            <div className="rounded-2xl border border-moss-200 bg-moss-50 p-5">
              <div className="text-[13px] text-moss-700 mb-1">School year</div>
              <div className="font-display text-3xl font-semibold text-moss-700">2026–27</div>
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-[19px] font-semibold text-ink">Your sections</h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(sections || []).map((sec) => (
              <div key={sec.id} className="rounded-2xl border border-line bg-white p-5 flex flex-col">
                <Badge tone={sec.grade_level === "1" ? "brass" : "moss"}>Grade {sec.grade_level}</Badge>
                <div className="font-display text-[17px] font-semibold text-ink mt-3">{sec.name}</div>
                <div className="flex items-center gap-1.5 text-[13px] text-ink-faint mt-1">
                  <Users size={14} /> {counts[sec.id] ?? "…"} learners
                </div>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <Button to={`/teacher/attendance/${sec.id}`} variant="outline" size="sm">Attendance</Button>
                  <Button to={`/teacher/grades/${sec.id}`} variant="primary" size="sm">Grades</Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="mt-10 rounded-2xl border border-line bg-paper-sunk p-5 flex items-start gap-4">
        <GraduationCap size={22} className="text-moss-600 shrink-0 mt-0.5" />
        <div className="flex-1">
          <div className="font-semibold text-ink text-[14.5px]">Report cards generate themselves</div>
          <p className="text-[13.5px] text-ink-soft mt-1 leading-relaxed">
            Once a quarter's scores are in, every learner's report card updates automatically —
            open any learner from the Grades screen to see one.
          </p>
        </div>
        <ChevronRight size={18} className="text-ink-faint shrink-0 mt-1 hidden sm:block" />
      </div>
    </AppShell>
  );
}
