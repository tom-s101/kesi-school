import { useEffect, useState } from "react";
import { Users, ChevronRight, GraduationCap, Plus, BookOpen } from "lucide-react";
import AppShell from "../components/AppShell";
import Button from "../components/Button";
import Badge from "../components/Badge";
import { useAuth } from "../context/AuthContext";
import { getSections, getStudentsForSection, createSection, addStudentToSection } from "../lib/api";
import { teacherNav } from "../lib/nav";

const GRADE_LEVELS = ["K", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

function SetupWizard({ profile, onDone }) {
  const [step, setStep] = useState("section"); // section | students
  const [gradeLevel, setGradeLevel] = useState("1");
  const [sectionName, setSectionName] = useState("");
  const [section, setSection] = useState(null);
  const [studentRows, setStudentRows] = useState([{ name: "", lrn: "" }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const createMySection = async (e) => {
    e.preventDefault();
    if (!profile?.school_id) { setError("Your account has no school assigned. Please contact your administrator."); return; }
    setBusy(true); setError("");
    try {
      const sec = await createSection({ schoolId: profile.school_id, gradeLevel, name: sectionName, adviserProfileId: profile.id });
      setSection(sec);
      setStep("students");
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };

  const addRow = () => setStudentRows((r) => [...r, { name: "", lrn: "" }]);
  const updateRow = (i, field, val) => setStudentRows((r) => r.map((row, idx) => idx === i ? { ...row, [field]: val } : row));

  const saveStudents = async (e) => {
    e.preventDefault();
    const valid = studentRows.filter((r) => r.name.trim());
    if (!valid.length) { onDone(); return; }
    setBusy(true); setError("");
    let added = 0;
    for (const row of valid) {
      try {
        await addStudentToSection({
          schoolId: profile.school_id,
          sectionId: section.id,
          lrn: row.lrn.trim() || `TEMP-${Date.now()}-${added}`,
          fullName: row.name.trim(),
        });
        added++;
      } catch (err) {
        // skip duplicate LRN errors, surface others
        if (!err.message?.includes("LRN")) setError(err.message);
      }
    }
    setBusy(false);
    onDone();
  };

  if (step === "section") {
    return (
      <div className="max-w-lg mx-auto">
        <div className="rounded-2xl border border-moss-200 bg-moss-50 p-6 mb-6">
          <BookOpen size={24} className="text-moss-600 mb-3" />
          <h2 className="font-display text-[20px] font-semibold text-ink mb-1">Set up your class</h2>
          <p className="text-[14px] text-ink-soft">Choose your grade level and give your section a name. You can add more sections later.</p>
        </div>
        <form onSubmit={createMySection} className="rounded-2xl border border-line bg-white p-6 space-y-5">
          <label className="block">
            <span className="text-[13px] font-semibold text-ink-soft">Grade level</span>
            <select value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[15px] text-ink focus:border-moss-400">
              {GRADE_LEVELS.map((g) => <option key={g} value={g}>{g === "K" ? "Kinder" : `Grade ${g}`}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="text-[13px] font-semibold text-ink-soft">Section name</span>
            <input required value={sectionName} onChange={(e) => setSectionName(e.target.value)}
              placeholder="e.g. Masipag, Mapagmahal, Section A…"
              className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[15px] text-ink focus:border-moss-400" />
          </label>
          {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2.5 text-[13px] text-rose-600">{error}</div>}
          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            {busy ? "Creating…" : "Create section →"}
          </Button>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="rounded-2xl border border-moss-200 bg-moss-50 p-6 mb-6">
        <h2 className="font-display text-[20px] font-semibold text-ink mb-1">Add your learners</h2>
        <p className="text-[14px] text-ink-soft">Enter each learner's name. LRN is optional — you can fill it in later.</p>
      </div>
      <form onSubmit={saveStudents} className="rounded-2xl border border-line bg-white p-6 space-y-4">
        <div className="grid grid-cols-[1fr_auto] gap-2 text-[11px] font-semibold text-ink-faint uppercase tracking-wide mb-1">
          <span>Full name</span><span className="w-32">LRN (optional)</span>
        </div>
        {studentRows.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_auto] gap-2">
            <input value={row.name} onChange={(e) => updateRow(i, "name", e.target.value)}
              placeholder={`Learner ${i + 1}`}
              className="rounded-lg border border-line bg-paper px-3 py-2 text-[14px] text-ink focus:border-moss-400" />
            <input value={row.lrn} onChange={(e) => updateRow(i, "lrn", e.target.value)}
              placeholder="LRN"
              className="w-32 rounded-lg border border-line bg-paper px-3 py-2 text-[14px] font-mono text-ink focus:border-moss-400" />
          </div>
        ))}
        <button type="button" onClick={addRow}
          className="flex items-center gap-1.5 text-[13px] font-semibold text-moss-700 hover:text-moss-800">
          <Plus size={14} /> Add another learner
        </button>
        {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2.5 text-[13px] text-rose-600">{error}</div>}
        <div className="flex gap-3 pt-2">
          <Button type="submit" size="lg" className="flex-1" disabled={busy}>
            {busy ? "Saving…" : "Save learners →"}
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={onDone} disabled={busy}>Skip</Button>
        </div>
      </form>
    </div>
  );
}

export default function TeacherDashboard() {
  const { profile } = useAuth();
  const [sections, setSections] = useState(null);
  const [counts, setCounts] = useState({});
  const [error, setError] = useState("");
  const [showWizard, setShowWizard] = useState(false);

  const loadSections = async () => {
    try {
      const secs = await getSections();
      setSections(secs);
      const pairs = await Promise.all(secs.map(async (s) => [s.id, (await getStudentsForSection(s.id)).length]));
      setCounts(Object.fromEntries(pairs));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => { loadSections(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const totalLearners = Object.values(counts).reduce((a, b) => a + b, 0);
  const firstName = (profile?.full_name || "").split(" ")[0] || "there";

  const handleWizardDone = () => { setShowWizard(false); loadSections(); };

  return (
    <AppShell
      nav={teacherNav()}
      subtitle="SY 2026–2027"
      title={`Magandang araw, ${firstName}!`}
      roleLabel={profile?.full_name || "Teacher"}
      schoolLabel={profile?.schools?.name || "No campus assigned yet"}
    >
      {error && <div className="rounded-xl bg-rose-50 border border-rose-500/20 px-4 py-3 text-[13.5px] text-rose-500 mb-6">{error}</div>}

      {showWizard ? (
        <SetupWizard profile={profile} onDone={handleWizardDone} />
      ) : sections && sections.length === 0 ? (
        <SetupWizard profile={profile} onDone={handleWizardDone} />
      ) : (
        <>
          <div className="grid sm:grid-cols-3 gap-4 mb-10">
            <div className="rounded-2xl border border-line bg-white p-5">
              <div className="text-[13px] text-ink-faint mb-1">Your sections</div>
              <div className="font-display text-3xl font-semibold text-ink">{sections ? sections.length : "—"}</div>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5">
              <div className="text-[13px] text-ink-faint mb-1">Learners</div>
              <div className="font-display text-3xl font-semibold text-ink">{sections ? totalLearners : "—"}</div>
            </div>
            <div className="rounded-2xl border border-moss-200 bg-moss-50 p-5">
              <div className="text-[13px] text-moss-700 mb-1">School year</div>
              <div className="font-display text-3xl font-semibold text-moss-700">2026–27</div>
            </div>
          </div>

          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-[19px] font-semibold text-ink">Your sections</h2>
            <button onClick={() => setShowWizard(true)}
              className="flex items-center gap-1.5 text-[13.5px] font-semibold text-moss-700 hover:text-moss-800">
              <Plus size={15} /> Add section
            </button>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(sections || []).map((sec) => (
              <div key={sec.id} className="rounded-2xl border border-line bg-white p-5 flex flex-col">
                <Badge tone="moss">Grade {sec.grade_level}</Badge>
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

      {!showWizard && sections && sections.length > 0 && (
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
      )}
    </AppShell>
  );
}
