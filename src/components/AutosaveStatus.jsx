import { Check, Loader2, AlertTriangle, Circle } from "lucide-react";

const CONFIG = {
  idle: { icon: Check, text: "All changes saved", cls: "text-ink-faint" },
  dirty: { icon: Circle, text: "Unsaved changes", cls: "text-brass-600" },
  saving: { icon: Loader2, text: "Saving…", cls: "text-moss-600", spin: true },
  saved: { icon: Check, text: "All changes saved", cls: "text-moss-600" },
  error: { icon: AlertTriangle, text: "Couldn't save — retrying", cls: "text-rose-500" },
};

export default function AutosaveStatus({ status }) {
  const c = CONFIG[status] || CONFIG.idle;
  const Icon = c.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium ${c.cls}`}>
      <Icon size={13} className={c.spin ? "animate-spin" : ""} fill={status === "dirty" ? "currentColor" : "none"} />
      {c.text}
    </span>
  );
}
