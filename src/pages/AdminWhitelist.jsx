import { useEffect, useState } from "react";
import { ShieldCheck, Plus, Trash2 } from "lucide-react";
import AppShell from "../components/AppShell";
import Button from "../components/Button";
import { useAuth } from "../context/AuthContext";
import { getWhitelist, addToWhitelist, removeFromWhitelist } from "../lib/api";
import { ADMIN_NAV } from "../lib/nav";

export default function AdminWhitelist() {
  const { profile } = useAuth();
  const [entries, setEntries] = useState(null);
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = () => getWhitelist().then(setEntries).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await addToWhitelist(email, note, profile.id);
      setEmail(""); setNote("");
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (em) => {
    try {
      await removeFromWhitelist(em);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell
      nav={ADMIN_NAV}
      subtitle="Access control"
      title="Allowed Emails"
      roleLabel={profile?.full_name}
      schoolLabel={profile?.role === "org_admin" ? "All campuses" : profile?.schools?.name}
    >
      <div className="flex items-start gap-2.5 rounded-xl bg-moss-50 border border-moss-200 px-4 py-3 mb-6 text-[13px] text-moss-700 max-w-2xl">
        <ShieldCheck size={16} className="shrink-0 mt-0.5" />
        <span>
          Only emails on this list can create a portal account — anyone else trying to sign up is
          rejected automatically, even if they know the shared password. Add every teacher's email
          here before you share the password with them.
        </span>
      </div>

      <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-4 mb-8 max-w-2xl">
        <div className="grid sm:grid-cols-[1.4fr_1fr_auto] gap-2.5">
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="teacher@kesi.edu.ph"
            className="rounded-lg border border-line bg-paper px-3 py-2 text-[14px]" />
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (optional) — e.g. Grade 4 teacher"
            className="rounded-lg border border-line bg-paper px-3 py-2 text-[14px]" />
          <Button type="submit" size="md" icon={Plus} disabled={busy}>{busy ? "Adding…" : "Add"}</Button>
        </div>
        {error && <div className="text-[12.5px] text-rose-500 mt-2.5">{error}</div>}
      </form>

      {!entries ? (
        <div className="text-ink-faint text-[14px] py-10 text-center">Loading…</div>
      ) : (
        <div className="rounded-2xl border border-line bg-white overflow-hidden divide-y divide-line max-w-2xl">
          {entries.map((e) => (
            <div key={e.email} className="flex items-center gap-3 px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <div className="text-[14px] font-medium text-ink truncate">{e.email}</div>
                {e.note && <div className="text-[12.5px] text-ink-faint truncate">{e.note}</div>}
              </div>
              <button onClick={() => remove(e.email)} className="text-ink-faint hover:text-rose-500 p-1.5" aria-label={`Remove ${e.email}`}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          {entries.length === 0 && <div className="px-5 py-8 text-center text-[14px] text-ink-soft">No emails added yet.</div>}
        </div>
      )}
    </AppShell>
  );
}
