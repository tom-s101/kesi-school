import { useState } from "react";
import { FileSpreadsheet } from "lucide-react";
import Button from "./Button";
import { exportToExcel } from "../lib/exportExcel";

export default function ExportDataButton({ scope, label = "Export to Excel" }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      await exportToExcel({ scope });
    } catch (err) {
      setError(err.message || "Export failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <Button onClick={run} variant="outline" size="sm" icon={FileSpreadsheet} disabled={busy}>
        {busy ? "Preparing…" : label}
      </Button>
      {error && <span className="text-[11.5px] text-rose-500">{error}</span>}
    </div>
  );
}
