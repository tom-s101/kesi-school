import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ChevronDown, FileText, Users, Plus, UserPlus } from "lucide-react";
import AppShell from "../components/AppShell";
import Badge from "../components/Badge";
import Button from "../components/Button";
import { useAuth } from "../context/AuthContext";
import { getSchools, getSections, getStudentsForSection, getAllProfiles, createSection, updateSection, addStudentToSection, updateEnrollmentStatus } from "../lib/api";
import { ADMIN_NAV } from "../lib/nav";

const GRADE_LEVELS = ["K", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"];

function AddSectionForm({ schoolId, teachers, onCreated }) {
  const [open, setOpen] = useState(false);
  const [gradeLevel, setGradeLevel] = useState("1");
  const [name, setName] = useState("");
  const [adviser, setAdviser] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await createSection({ schoolId, gradeLevel, name, adviserProfileId: adviser || null });
      setName(""); setAdviser(""); setOpen(false);
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-[13.5px] font-semibold text-moss-700 hover:text-moss-800">
        <Plus size={15} /> Add a section
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-4 space-y-3">
      <div className="grid sm:grid-cols-3 gap-3">
        <label className="block">
          <span className="text-[12px] font-semibold text-ink-soft">Grade level</span>
          <select value={gradeLevel} onChange={(e) => setGradeLevel(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-paper px-2.5 py-2 text-[14px]">
            {GRADE_LEVELS.map((g) => <option key={g} value={g}>{g === "K" ? "Kinder" : `Grade ${g}`}</option>)}
          </select>
        </label>
        <label className="block sm:col-span-1">
          <span className="text-[12px] font-semibold text-ink-soft">Section name</span>
          <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Grade 3 – Masipag"
            className="mt-1 w-full rounded-lg border border-line bg-paper px-2.5 py-2 text-[14px]" />
        </label>
        <label className="block">
          <span className="text-[12px] font-semibold text-ink-soft">Adviser (optional)</span>
          <select value={adviser} onChange={(e) => setAdviser(e.target.value)} className="mt-1 w-full rounded-lg border border-line bg-paper px-2.5 py-2 text-[14px]">
            <option value="">Assign later</option>
            {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name || t.email}</option>)}
          </select>
        </label>
      </div>
      {error && <div className="text-[12.5px] text-rose-500">{error}</div>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>{busy ? "Creating…" : "Create section"}</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}

function AddStudentForm({ schoolId, sectionId, onAdded }) {
  const [open, setOpen] = useState(false);
  const [lrn, setLrn] = useState("");
  const [fullName, setFullName] = useState("");
  const [guardian, setGuardian] = useState("");
  const [gender, setGender] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await addStudentToSection({ schoolId, sectionId, lrn, fullName, guardianName: guardian, gender: gender || null });
      setLrn(""); setFullName(""); setGuardian(""); setGender(""); setOpen(false);
      onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-[13px] font-medium text-moss-700 hover:text-moss-800 px-5 py-3">
        <UserPlus size={14} /> Add a learner
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="px-5 py-4 bg-paper-sunk space-y-2.5">
      <div className="grid sm:grid-cols-4 gap-2.5">
        <input required value={lrn} onChange={(e) => setLrn(e.target.value)} placeholder="LRN (12 digits)"
          className="rounded-lg border border-line bg-white px-2.5 py-2 text-[13.5px] font-mono" />
        <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name"
          className="rounded-lg border border-line bg-white px-2.5 py-2 text-[13.5px]" />
        <select value={gender} onChange={(e) => setGender(e.target.value)} className="rounded-lg border border-line bg-white px-2.5 py-2 text-[13.5px] text-ink-soft">
          <option value="">Gender (optional)</option>
          <option value="M">Male</option>
          <option value="F">Female</option>
          <option value="Unspecified">Prefer not to say</option>
        </select>
        <input value={guardian} onChange={(e) => setGuardian(e.target.value)} placeholder="Guardian (optional)"
          className="rounded-lg border border-line bg-white px-2.5 py-2 text-[13.5px]" />
      </div>
      {error && <div className="text-[12.5px] text-rose-500">{error}</div>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={busy}>{busy ? "Adding…" : "Add learner"}</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Cancel</Button>
      </div>
    </form>
  );
}

export default function AdminSchool() {
  const { schoolId: paramSchoolId } = useParams();
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [schools, setSchools] = useState(null);
  const [sections, setSections] = useState(null);
  const [rosters, setRosters] = useState({});
  const [teachers, setTeachers] = useState([]);
  const [error, setError] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);

  useEffect(() => {
    getSchools().then((s) => {
      setSchools(s);
      if (!paramSchoolId && s.length) navigate(`/admin/schools/${s[0].id}`, { replace: true });
    }).catch((err) => setError(err.message));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const schoolId = paramSchoolId;

  useEffect(() => {
    if (!schoolId) return;
    let cancelled = false;
    setSections(null);
    (async () => {
      try {
        const [secs, profiles] = await Promise.all([getSections({ schoolId }), getAllProfiles()]);
        if (cancelled) return;
        setSections(secs);
        setTeachers(profiles.filter((p) => p.school_id === schoolId));
        const rosterEntries = await Promise.all(secs.map(async (s) => [s.id, await getStudentsForSection(s.id, { includeInactive: true })]));
        if (!cancelled) setRosters(Object.fromEntries(rosterEntries));
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    })();
    return () => { cancelled = true; };
  }, [schoolId, refreshTick]);

  const refresh = () => setRefreshTick((t) => t + 1);
  const school = (schools || []).find((s) => s.id === schoolId);

  return (
    <AppShell
      nav={ADMIN_NAV}
      subtitle="SY 2026–2027"
      title={school?.name || "School"}
      roleLabel={profile?.full_name}
      schoolLabel={school ? `${school.town}` : ""}
    >
      {error && <div className="rounded-xl bg-rose-50 border border-rose-500/20 px-4 py-3 text-[13.5px] text-rose-500 mb-5">{error}</div>}

      {schools && schools.length > 1 && (
        <div className="relative mb-6 max-w-xs">
          <select value={schoolId || ""} onChange={(e) => navigate(`/admin/schools/${e.target.value}`)}
            className="w-full appearance-none rounded-xl border border-line bg-white px-3.5 py-2.5 text-[14.5px] font-medium text-ink focus:border-moss-400">
            {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <ChevronDown size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint pointer-events-none" />
        </div>
      )}

      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-[19px] font-semibold text-ink">Sections</h2>
        {school && <AddSectionForm schoolId={school.id} teachers={teachers} onCreated={refresh} />}
      </div>

      {!sections ? (
        <div className="text-ink-faint text-[14px] py-10 text-center">Loading…</div>
      ) : sections.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-10 text-center">
          <Users size={26} className="text-ink-faint mx-auto mb-3" />
          <div className="font-display text-[17px] font-semibold text-ink">No sections yet</div>
          <p className="text-[13.5px] text-ink-soft mt-1.5">Add the first section above to start setting up this campus.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec) => (
            <div key={sec.id} className="rounded-2xl border border-line bg-white overflow-hidden">
              <div className="flex items-center justify-between px-5 py-3.5 bg-paper-sunk border-b border-line gap-3 flex-wrap">
                <span className="font-medium text-ink text-[14.5px]">{sec.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-[12.5px] text-ink-faint">{rosters[sec.id]?.filter((s) => s.status === "active").length ?? "…"} learners</span>
                  <AdviserPicker section={sec} teachers={teachers} onChanged={refresh} />
                </div>
              </div>
              <div className="divide-y divide-line">
                {(rosters[sec.id] || []).map((s) => (
                  <div key={s.id} className="flex items-center gap-3 px-5 py-3 hover:bg-paper-sunk transition-colors">
                    <Link to={`/teacher/student/${s.id}`} className="flex items-center gap-3 flex-1 min-w-0">
                      <FileText size={16} className="text-ink-faint shrink-0" />
                      <span className={`text-[14px] flex-1 truncate ${s.status !== "active" ? "text-ink-faint line-through" : "text-ink"}`}>{s.full_name}</span>
                      <span className="text-[12px] text-ink-faint font-mono shrink-0">{s.lrn}</span>
                    </Link>
                    <StatusPicker enrollmentId={s.enrollmentId} status={s.status} onChanged={refresh} />
                  </div>
                ))}
              </div>
              <div className="border-t border-line">
                <AddStudentForm schoolId={school.id} sectionId={sec.id} onAdded={refresh} />
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}

function AdviserPicker({ section, teachers, onChanged }) {
  const [value, setValue] = useState(section.adviser_profile_id || "");
  const [busy, setBusy] = useState(false);

  const change = async (e) => {
    const v = e.target.value;
    setValue(v);
    setBusy(true);
    try {
      await updateSection(section.id, { adviser_profile_id: v || null });
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  return (
    <select value={value} onChange={change} disabled={busy}
      className="rounded-lg border border-line bg-white px-2 py-1 text-[12.5px] text-ink-soft">
      <option value="">No adviser assigned</option>
      {teachers.map((t) => <option key={t.id} value={t.id}>{t.full_name || t.email}</option>)}
    </select>
  );
}

function StatusPicker({ enrollmentId, status, onChanged }) {
  const [busy, setBusy] = useState(false);

  const change = async (e) => {
    setBusy(true);
    try {
      await updateEnrollmentStatus(enrollmentId, e.target.value);
      onChanged();
    } finally {
      setBusy(false);
    }
  };

  return (
    <select value={status} onChange={change} disabled={busy}
      className={`shrink-0 rounded-lg border px-2 py-1 text-[11.5px] font-medium ${
        status === "active" ? "border-line bg-white text-ink-soft" : "border-brass-200 bg-brass-50 text-brass-700"
      }`}>
      <option value="active">Active</option>
      <option value="dropped">Dropped</option>
      <option value="transferred">Transferred</option>
    </select>
  );
}
