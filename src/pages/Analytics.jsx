import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Users, TrendingDown, GraduationCap, CalendarCheck2, ShieldAlert, ShieldCheck } from "lucide-react";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import { getSchoolAnalytics, getOrgAnalytics } from "../lib/api";
import { teacherNav, ADMIN_NAV } from "../lib/nav";

function StatCard({ icon: Icon, label, value, sub, tone = "default" }) {
  return (
    <div className={`rounded-2xl border p-5 ${tone === "warn" ? "border-brass-200 bg-brass-50" : "border-line bg-white"}`}>
      <Icon size={18} className={tone === "warn" ? "text-brass-600" : "text-moss-600"} />
      <div className="text-[13px] text-ink-faint mt-2">{label}</div>
      <div className={`font-display text-2xl font-semibold mt-0.5 ${tone === "warn" ? "text-brass-700" : "text-ink"}`}>{value}</div>
      {sub && <div className="text-[12px] text-ink-faint mt-0.5">{sub}</div>}
    </div>
  );
}

function GenderBar({ male, female, unspecified }) {
  const total = (male || 0) + (female || 0) + (unspecified || 0);
  if (!total) return <div className="text-[12.5px] text-ink-faint">No data yet</div>;
  const pct = (n) => (n / total) * 100;
  return (
    <div>
      <div className="h-3 rounded-full overflow-hidden flex bg-paper-sunk">
        <div style={{ width: `${pct(male)}%` }} className="bg-moss-500" title={`Male: ${male}`} />
        <div style={{ width: `${pct(female)}%` }} className="bg-brass-400" title={`Female: ${female}`} />
        <div style={{ width: `${pct(unspecified)}%` }} className="bg-ink/20" title={`Unspecified: ${unspecified}`} />
      </div>
      <div className="flex gap-4 mt-2 text-[12px] text-ink-soft">
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-moss-500" /> {male} male</span>
        <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brass-400" /> {female} female</span>
        {unspecified > 0 && <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-ink/20" /> {unspecified} unspecified</span>}
      </div>
    </div>
  );
}

export default function Analytics() {
  const { profile } = useAuth();
  const [schools, setSchools] = useState(null);
  const [org, setOrg] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([getSchoolAnalytics(), getOrgAnalytics()])
      .then(([s, o]) => { setSchools(s); setOrg(o); })
      .catch((err) => setError(err.message));
  }, []);

  const isAdmin = profile?.role === "org_admin" || profile?.role === "school_admin";
  const nav = isAdmin ? ADMIN_NAV : teacherNav();

  const chartData = (schools || [])
    .filter((s) => s.active_learners > 0)
    .map((s) => ({ name: s.school_name.replace("Katutubo Excel School – ", "").replace("Katutubo Excel ", ""), passing: s.passing_rate_pct ?? 0 }));

  return (
    <AppShell
      nav={nav}
      subtitle="All six campuses · aggregate only"
      title="Analytics"
      roleLabel={profile?.full_name}
      schoolLabel={isAdmin ? (profile?.role === "org_admin" ? "All campuses" : profile?.schools?.name) : profile?.schools?.name}
    >
      {error && <div className="rounded-xl bg-rose-50 border border-rose-500/20 px-4 py-3 text-[13.5px] text-rose-500 mb-6">{error}</div>}

      <div className="flex items-start gap-2.5 rounded-xl bg-moss-50 border border-moss-200 px-4 py-3 mb-8 text-[13px] text-moss-700">
        <ShieldCheck size={16} className="shrink-0 mt-0.5" />
        <span>
          These numbers are org-wide by design, so every campus can see how the organization is
          doing as a whole. They're aggregate counts and percentages only — no individual learner's
          name, grade, or record is exposed outside their own school's staff.
        </span>
      </div>

      <h2 className="font-display text-[19px] font-semibold text-ink mb-4">Organization-wide</h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        <StatCard icon={Users} label="Active learners" value={org ? org.active_learners : "—"} sub={org ? `${org.school_count} campuses` : ""} />
        <StatCard icon={TrendingDown} label="Attrition rate" value={org ? `${org.attrition_rate_pct ?? 0}%` : "—"} sub={org ? `${org.inactive_learners} dropped/transferred` : ""} />
        <StatCard icon={GraduationCap} label="Passing rate" value={org?.passing_rate_pct != null ? `${org.passing_rate_pct}%` : "—"} sub="Numerically graded learners" />
        <StatCard icon={CalendarCheck2} label="Attendance rate" value={org?.attendance_rate_pct != null ? `${org.attendance_rate_pct}%` : "—"} sub="Present + late, all marks" />
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-10">
        <div className="rounded-2xl border border-line bg-white p-5">
          <div className="text-[13px] font-semibold text-ink-soft mb-3">Gender distribution, org-wide</div>
          {org && <GenderBar male={org.male_count} female={org.female_count} unspecified={org.unspecified_gender_count} />}
        </div>
        <div className="rounded-2xl border border-brass-200 bg-brass-50 p-5">
          <ShieldAlert size={18} className="text-brass-600 mb-2" />
          <div className="text-[13px] text-brass-700 mb-1">Learners needing attention</div>
          <div className="font-display text-2xl font-semibold text-brass-700">{org ? org.at_risk_learners : "—"}</div>
          <div className="text-[12px] text-brass-700/80 mt-1">Below a 75% weighted average in at least one numerically graded quarter, org-wide</div>
        </div>
      </div>

      {chartData.length > 0 && (
        <div className="rounded-2xl border border-line bg-white p-5 mb-10">
          <div className="text-[13px] font-semibold text-ink-soft mb-4">Passing rate by campus</div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E1D6" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#54564A" }} />
              <YAxis tick={{ fontSize: 12, fill: "#54564A" }} domain={[0, 100]} />
              <Tooltip formatter={(v) => `${v}%`} contentStyle={{ borderRadius: 10, border: "1px solid #E4E1D6", fontSize: 13 }} />
              <Bar dataKey="passing" radius={[6, 6, 0, 0]}>
                {chartData.map((d, i) => (
                  <Cell key={i} fill={d.passing >= 75 ? "#6A8E44" : "#B8863B"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <h2 className="font-display text-[19px] font-semibold text-ink mb-4">By campus</h2>
      <div className="space-y-4">
        {(schools || []).map((s) => (
          <div key={s.school_id} className="rounded-2xl border border-line bg-white p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <div className="font-display text-[16.5px] font-semibold text-ink">{s.school_name}</div>
              <div className="text-[12.5px] text-ink-faint">{s.town} · {s.section_count} section{s.section_count === 1 ? "" : "s"} · {s.teacher_count} teacher{s.teacher_count === 1 ? "" : "s"}</div>
            </div>
            {s.active_learners === 0 ? (
              <div className="text-[13.5px] text-ink-faint">Not yet set up — no learners enrolled.</div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div>
                  <div className="text-[11px] text-ink-faint uppercase tracking-wide mb-1">Learners</div>
                  <div className="text-[18px] font-semibold text-ink">{s.active_learners}</div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-faint uppercase tracking-wide mb-1">Attrition</div>
                  <div className="text-[18px] font-semibold text-ink">{s.attrition_rate_pct ?? 0}%</div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-faint uppercase tracking-wide mb-1">Passing rate</div>
                  <div className="text-[18px] font-semibold text-ink">{s.passing_rate_pct != null ? `${s.passing_rate_pct}%` : "—"}</div>
                </div>
                <div>
                  <div className="text-[11px] text-ink-faint uppercase tracking-wide mb-1">Attendance</div>
                  <div className="text-[18px] font-semibold text-ink">{s.attendance_rate_pct != null ? `${s.attendance_rate_pct}%` : "—"}</div>
                </div>
                <div className="sm:col-span-2 lg:col-span-4">
                  <div className="text-[11px] text-ink-faint uppercase tracking-wide mb-1.5">Gender distribution</div>
                  <GenderBar male={s.male_count} female={s.female_count} unspecified={s.unspecified_gender_count} />
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </AppShell>
  );
}
