import { useState } from "react";
import { downloadFile } from "../api";

export default function ExportButton() {
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const today = new Date().toISOString().slice(0, 10);
      await downloadFile(`/export/excel?tz=${encodeURIComponent(tz)}`, `NeoSight-export-${today}.xlsx`);
    } catch (err) {
      window.alert(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={handleClick} disabled={busy} className="btn btn-secondary">
      {busy ? "Preparing..." : "Export to Excel"}
    </button>
  );
}