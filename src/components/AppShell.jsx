import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut } from "lucide-react";
import logo from "../assets/kesi-logo.svg";
import { useAuth } from "../context/AuthContext";

export default function AppShell({ nav, title, subtitle, actions, roleLabel, schoolLabel, children }) {
  const { pathname } = useLocation();
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-paper flex">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex md:w-60 md:flex-col md:border-r md:border-line md:bg-paper-card md:sticky md:top-0 md:h-screen">
        <Link to="/" className="flex items-center gap-2.5 px-5 pt-6 pb-5">
          <img src={logo} alt="" width={30} height={30} />
          <div className="leading-tight">
            <div className="font-display font-semibold text-[17px] text-ink">KESI Portal</div>
            <div className="text-[10px] uppercase tracking-[0.14em] text-ink-faint">Pilot testing</div>
          </div>
        </Link>
        <nav className="flex-1 px-3 space-y-0.5">
          {nav.map((item) => {
            const active = pathname === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px] font-medium transition-colors ${
                  active ? "bg-moss-100 text-moss-700" : "text-ink-soft hover:bg-ink/[0.04]"
                }`}
              >
                <Icon size={18} strokeWidth={2.1} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="px-5 py-5 border-t border-line">
          <div className="text-[13px] font-semibold text-ink truncate">{roleLabel}</div>
          <div className="text-[12px] text-ink-faint truncate">{schoolLabel}</div>
          <button onClick={handleSignOut} className="mt-3 flex items-center gap-1.5 text-[12.5px] font-medium text-ink-faint hover:text-rose-500 transition-colors">
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col pb-20 md:pb-0">
        {/* Mobile top bar */}
        <header className="md:hidden sticky top-0 z-30 flex items-center justify-between gap-3 bg-paper-card/95 backdrop-blur border-b border-line px-4 py-3">
          <Link to="/" className="flex items-center gap-2">
            <img src={logo} alt="" width={24} height={24} />
            <span className="font-display font-semibold text-[15px] text-ink">KESI Portal</span>
          </Link>
          <button onClick={handleSignOut} className="text-ink-faint hover:text-rose-500 p-1.5" aria-label="Sign out">
            <LogOut size={18} />
          </button>
        </header>

        <div className="px-4 sm:px-6 md:px-10 pt-6 md:pt-8 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              {subtitle && <div className="text-[13px] font-semibold text-moss-600 uppercase tracking-wide mb-1">{subtitle}</div>}
              <h1 className="font-display text-[26px] sm:text-[30px] font-semibold text-ink leading-tight">{title}</h1>
            </div>
            {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
          </div>
        </div>

        <main className="flex-1 px-4 sm:px-6 md:px-10 pb-10">{children}</main>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="no-print md:hidden fixed bottom-0 left-0 right-0 z-40 bg-paper-card border-t border-line grid" style={{ gridTemplateColumns: `repeat(${nav.length}, minmax(0,1fr))` }}>
        {nav.map((item) => {
          const active = pathname === item.to;
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium ${
                active ? "text-moss-700" : "text-ink-faint"
              }`}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 2} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
