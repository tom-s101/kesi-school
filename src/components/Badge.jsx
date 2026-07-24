const TONES = {
  moss: "bg-moss-100 text-moss-700",
  brass: "bg-brass-100 text-brass-700",
  rose: "bg-rose-50 text-rose-500",
  ink: "bg-ink/[0.06] text-ink-soft",
};

export default function Badge({ tone = "moss", children, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold font-sans ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}
