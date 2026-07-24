import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import AppShell from "../components/AppShell";
import { useAuth } from "../context/AuthContext";
import { getAllProfiles, getSchools, updateStaffAssignment } from "../lib/api";
import { ADMIN_NAV } from "../lib/nav";

const ROLES = [
  { value: "teacher", label: "Teacher" },
  { value: "school_admin", label: "School Admin" },
  { value: "org_admin", label: "Org Admin" },
];

function StaffRow({ person, schools, onSaved }) {
  const [role, setRole] = useState(person.role);
  const [schoolId, setSchoolId] = useState(person.school_id || "");
  const [phone, setPhone] = useState(person.phone_number || "");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);

  const dirty = role !== person.role || schoolId !== (person.school_id || "") || phone !== (person.phone_number || "");

  const save = async () => {
    setBusy(true);
    try {
      await updateStaffAssignment(person.id, { role, schoolId: schoolId || null, phoneNumber: phone.trim() || null });
      setSaved(true);
      onSaved();
      setTimeout(() => setSaved(false), 1500);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 px-5 py-4">
      <div className="min-w-0 flex-1">
        <div className="text-[14.5px] font-medium text-ink truncate">{person.full_name || "—"}</div>
        <div className="text-[12.5px] text-ink-faint truncate">{person.email}</div>
      </div>
      <div className="flex items-center gap-2 shrink-0 flex-wrap">
        <div className="relative">
          <MessageCircle size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-ink-faint" />
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+639171234567"
            title="WhatsApp number in international format, for the score-texting bot"
            className="rounded-lg border border-line bg-white pl-6 pr-2.5 py-1.5 text-[12.5px] font-mono w-36"
          />
        </div>
        <select value={role} onChange={(e) => setRole(e.target.value)} className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px]">
          {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <select value={schoolId} onChange={(e) => setSchoolId(e.target.value)} className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[13px]">
          <option value="">No campus</option>
          {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <button
          onClick={save}
          disabled={!dirty || busy}
          className={`rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
            dirty ? "bg-moss-600 text-white hover:bg-moss-700" : "bg-paper-sunk text-ink-faint"
          }`}
        >
          {busy ? "Saving…" : saved ? "Saved" : "Save"}
        </button>
      </div>
    </div>
  );
}

export default function AdminStaff() {
  const { profile } = useAuth();
  const [people, setPeople] = useState(null);
  const [schools, setSchools] = useState([]);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    Promise.all([getAllProfiles(), getSchools()])
      .then(([p, s]) => { setPeople(p); setSchools(s); })
      .catch((err) => setError(err.message));
  }, [tick]);

  return (
    <AppShell
      nav={ADMIN_NAV}
      subtitle="Access control"
      title="Manage Staff"
      roleLabel={profile?.full_name}
      schoolLabel={profile?.role === "org_admin" ? "All campuses" : profile?.schools?.name}
    >
      <p className="text-[14px] text-ink-soft mb-6 max-w-2xl">
        Everyone who signs up starts as an unassigned teacher. Assign their campus and role here.
        Add a WhatsApp number (with country code, e.g. <span className="font-mono">+639171234567</span>)
        to let that teacher text in scores — see the Analytics tab's setup note, or README.md, for
        how to turn that on.
      </p>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-500/20 px-4 py-3 text-[13.5px] text-rose-500 mb-6">{error}</div>}

      {!people ? (
        <div className="text-ink-faint text-[14px] py-10 text-center">Loading…</div>
      ) : (
        <div className="rounded-2xl border border-line bg-white overflow-hidden divide-y divide-line">
          {people.map((p) => (
            <StaffRow key={p.id} person={p} schools={schools} onSaved={() => setTick((t) => t + 1)} />
          ))}
          {people.length === 0 && <div className="px-5 py-8 text-center text-[14px] text-ink-soft">No accounts yet.</div>}
        </div>
      )}
    </AppShell>
  );
}
