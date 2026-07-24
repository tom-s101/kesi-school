import logo from "../assets/kesi-logo.svg";

export default function Logo({ size = 36, withWordmark = true, dark = false, className = "" }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <img src={logo} alt="" width={size} height={size} className="shrink-0" />
      {withWordmark && (
        <div className="leading-tight">
          <div className={`font-display font-semibold tracking-tight ${dark ? "text-paper" : "text-ink"}`} style={{ fontSize: size * 0.42 }}>
            KESI Portal
          </div>
          <div className={`text-[11px] font-sans uppercase tracking-[0.14em] ${dark ? "text-paper/60" : "text-ink-faint"}`}>
            Katutubo Excel Schools
          </div>
        </div>
      )}
    </div>
  );
}
