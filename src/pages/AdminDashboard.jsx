import { useEffect, useState } from "react";
import { LayoutGrid, School as SchoolIcon, Users2, ChevronRight, Users } from "lucide-react";
import AppShell from "../components/AppShell";
import Badge from "../components/Badge";
import Button from "../components/Button";
import ExportDataButton from "../components/ExportDataButton";
import { useAuth } from "../context/AuthContext";
import { getSchools, getOrgCounts } from "../lib/api";
import { ADMIN_NAV } from "../lib/nav";

export default function AdminDashboard() {
  const { profile } = useAuth();
  const [schools, setSchools] = useState(null);
  const [counts, setCounts] = useState({ learnersBySchool: {}, teachersBySchool: {} });
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getSchools(), getOrgCounts()])
      .then(([s, c]) => { setSchools(s); setCounts(c); })
      .catch((err) => setError(err.message));
  }, []);

  const totalLearners = Object.values(counts.learnersBySchool).reduce((a, b) => a + b, 0);
  const totalTeachers = Object.values(counts.teachersBySchool).reduce((a, b) => a + b, 0);

  return (
    <AppShell
      nav={ADMIN_NAV}
      subtitle="SY 2026–2027"
      title="Organization Overview"
      roleLabel={profile?.full_name || "Admin"}
      schoolLabel={profile?.role === "org_admin" ? "All campuses" : profile?.schools?.name}
      actions={<ExportDataButton scope={profile?.role === "org_admin" ? "org-wide" : "school"} label="Export to Excel" />}
    >
      {error && <div className="rounded-xl bg-rose-50 border border-rose-500/20 px-4 py-3 text-[13.5px] text-rose-500 mb-6">{error}</div>}

      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        <div className="rounded-2xl border border-line bg-white p-5">
          <SchoolIcon size={18} className="text-moss-600 mb-2" />
          <div className="text-[13px] text-ink-faint">Schools visible to you</div>
          <div className="font-display text-2xl font-semibold text-ink">{schools ? schools.length : "—"}</div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <Users size={18} className="text-moss-600 mb-2" />
          <div className="text-[13px] text-ink-faint">Learners enrolled</div>
          <div className="font-display text-2xl font-semibold text-ink">{schools ? totalLearners : "—"}</div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5">
          <Users2 size={18} className="text-moss-600 mb-2" />
          <div className="text-[13px] text-ink-faint">Teachers with accounts</div>
          <div className="font-display text-2xl font-semibold text-ink">{schools ? totalTeachers : "—"}</div>
        </div>
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-[19px] font-semibold text-ink">Schools</h2>
      </div>
      <div className="rounded-2xl border border-line bg-white overflow-hidden divide-y divide-line">
        {(schools || []).map((s) => {
          const learners = counts.learnersBySchool[s.id] || 0;
          return (
            <div key={s.id} className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-ink text-[14.5px]">{s.name}</span>
                  <Badge tone={s.level === "Elementary" ? "moss" : "brass"}>{s.level}</Badge>
                  {learners === 0 && <Badge tone="ink">Not yet set up</Badge>}
                </div>
                <div className="text-[12.5px] text-ink-faint mt-0.5">
                  {s.town} · {learners} learners · {counts.teachersBySchool[s.id] || 0} teachers
                </div>
              </div>
              <Button to={`/admin/schools/${s.id}`} variant="outline" size="sm" iconRight={ChevronRight}>View school</Button>
            </div>
          );
        })}
        {schools && schools.length === 0 && (
          <div className="px-5 py-8 text-center text-[14px] text-ink-soft">No schools visible to your account yet.</div>
        )}
      </div>
    </AppShell>
  );
}
