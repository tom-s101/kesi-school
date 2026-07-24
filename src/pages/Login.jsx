import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowRight, Mail, CheckCircle2, ChevronDown } from "lucide-react";
import Logo from "../components/Logo";
import Button from "../components/Button";
import { useAuth } from "../context/AuthContext";
import { isSupabaseConfigured } from "../lib/supabaseClient";
import { getSchools } from "../lib/api";

export default function Login() {
  const [mode, setMode] = useState("signin"); // signin | signup
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [schools, setSchools] = useState([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  // Load school list when switching to signup tab
  useEffect(() => {
    if (mode === "signup" && isSupabaseConfigured && schools.length === 0) {
      getSchools()
        .then(setSchools)
        .catch(() => {}); // silently fail — select shows empty if RLS blocks
    }
  }, [mode, schools.length]);

  const friendlyError = (err) => {
    // Supabase trigger exceptions sometimes come back as "{}" or a raw object
    const raw = err?.message ?? "";
    if (!raw || raw === "{}" || raw === "[object Object]") {
      return "Something went wrong. Please try again, or contact your administrator.";
    }
    // Whitelist trigger message
    if (raw.includes("not authorized") || raw.includes("whitelist") || raw.includes("Allowed Emails")) {
      return "This email isn't on the approved list yet. Ask your administrator to add it under Allowed Emails.";
    }
    // Database error wrapping the trigger message
    if (raw.toLowerCase().includes("database error")) {
      return "This email isn't on the approved list yet. Ask your administrator to add it under Allowed Emails.";
    }
    return raw;
  };

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await signIn(email, password);
        if (error) throw error;
        navigate("/app");
      } else {
        const { data, error } = await signUp(email, password, fullName, schoolId);
        if (error) throw error;
        if (data.session) navigate("/app");
        else setCheckEmail(true);
      }
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-paper flex flex-col items-center justify-center px-6 text-center">
        <Logo size={36} className="mb-8" />
        <div className="max-w-sm rounded-2xl border border-brass-200 bg-brass-50 p-6">
          <h1 className="font-display text-[19px] font-semibold text-ink mb-2">Backend not connected yet</h1>
          <p className="text-[14px] text-ink-soft leading-relaxed">
            This preview isn't pointed at a Supabase project. Add <code className="font-mono text-[13px]">VITE_SUPABASE_URL</code> and{" "}
            <code className="font-mono text-[13px]">VITE_SUPABASE_ANON_KEY</code> to a <code className="font-mono text-[13px]">.env</code> file — see README.md.
          </p>
        </div>
      </div>
    );
  }

  if (checkEmail) {
    return (
      <div className="min-h-screen bg-paper flex flex-col items-center justify-center px-6 text-center">
        <Logo size={36} className="mb-8" />
        <div className="max-w-sm rounded-2xl border border-line bg-white shadow-soft p-6">
          <Mail size={26} className="text-moss-600 mx-auto mb-3" />
          <h1 className="font-display text-[19px] font-semibold text-ink mb-2">Check your email</h1>
          <p className="text-[14px] text-ink-soft leading-relaxed">
            We sent a confirmation link to <span className="font-medium text-ink">{email}</span>. Once you confirm,
            come back and sign in.
          </p>
          <Button variant="outline" size="sm" className="mt-5" onClick={() => { setCheckEmail(false); setMode("signin"); }}>
            Back to sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper flex flex-col">
      <header className="px-5 sm:px-8 py-5">
        <Link to="/"><Logo size={32} /></Link>
      </header>

      <div className="flex-1 flex items-center justify-center px-5 pb-16">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <h1 className="font-display text-[26px] font-semibold text-ink">
              {mode === "signin" ? "Welcome back" : "Create your account"}
            </h1>
            <p className="text-ink-soft text-[14.5px] mt-1.5">
              {mode === "signin"
                ? "Sign in to your school's portal."
                : "Select your campus and fill in your details below."}
            </p>
          </div>

          <form onSubmit={submit} className="rounded-2xl border border-line bg-white shadow-soft p-6 space-y-5">
            <div className="grid grid-cols-2 gap-2 p-1 bg-paper-sunk rounded-xl">
              <button type="button" onClick={() => setMode("signin")}
                className={`rounded-lg py-2 text-[13.5px] font-semibold transition-colors ${mode === "signin" ? "bg-white shadow-soft text-ink" : "text-ink-faint"}`}>
                Sign in
              </button>
              <button type="button" onClick={() => setMode("signup")}
                className={`rounded-lg py-2 text-[13.5px] font-semibold transition-colors ${mode === "signup" ? "bg-white shadow-soft text-ink" : "text-ink-faint"}`}>
                Create account
              </button>
            </div>

            {mode === "signup" && (
              <label className="block">
                <span className="text-[13px] font-semibold text-ink-soft">Full name</span>
                <input required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Juana D. Reyes"
                  className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[15px] text-ink focus:border-moss-400" />
              </label>
            )}

            {/* School / Campus selector — signup only */}
            {mode === "signup" && (
              <label className="block">
                <span className="text-[13px] font-semibold text-ink-soft">School / Campus</span>
                <div className="relative mt-1.5">
                  <select
                    required
                    value={schoolId}
                    onChange={(e) => setSchoolId(e.target.value)}
                    className="w-full appearance-none rounded-xl border border-line bg-white px-3.5 py-3 text-[15px] text-ink focus:border-moss-400 pr-9"
                  >
                    <option value="">— Select your campus —</option>
                    {schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={15} className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-faint" />
                </div>
              </label>
            )}

            <label className="block">
              <span className="text-[13px] font-semibold text-ink-soft">Email</span>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@kesi.edu.ph"
                className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[15px] text-ink focus:border-moss-400" />
            </label>

            <label className="block">
              <span className="text-[13px] font-semibold text-ink-soft">Password</span>
              <input required type="password" minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters"
                className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-3 text-[15px] text-ink focus:border-moss-400" />
            </label>

            {error && (
              <div className="rounded-lg bg-rose-50 border border-rose-500/20 px-3 py-2.5 text-[13px] text-rose-500">{error}</div>
            )}

            <Button type="submit" size="lg" className="w-full" disabled={busy} iconRight={busy ? undefined : ArrowRight}>
              {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}
            </Button>

            {mode === "signup" && (
              <p className="flex items-start gap-1.5 text-[12.5px] text-ink-faint leading-relaxed">
                <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                Your email must be on your administrator's approved list before you can sign up.
              </p>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
