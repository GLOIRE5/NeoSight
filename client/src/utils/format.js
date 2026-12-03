const DAY = 24 * 60 * 60 * 1000;

export const LOW_GA_WEEKS = 35;
export const LOW_BW_GRAMS = 1800;

export const RISK_FACTOR_LABELS = {
  lessThan35WeeksGA: "Less than 35 weeks GA",
  lowBirthWeight: "Low birth weight (<1.80 kg)",
  rds: "RDS",
  sepsis: "Sepsis",
  poorWeightGain: "Poor weight gain",
  transfusion: "Transfusion",
  apneicAttacks: "Apneic attacks",
  asphyxia: "Asphyxia",
  anemia: "Anemia",
  pda: "PDA",
  ivh: "IVH",
  nec: "NEC",
  oxygenProvided: "Oxygen provided",
};

export const PLUS_LABELS = { no_plus: "No plus", pre_plus: "Pre-plus", plus: "Plus" };
export const IRIS_LABELS = { wellDilated: "Well dilated", smallPupil: "Small pupil", vesselDilated: "Vessel dilated" };
export const VITREOUS_LABELS = { clear: "Clear", haze: "Haze" };

export function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  });
}

export function formatDateTime(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-GB", {
    day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

// "2026-10-01T00:00:00.000Z" -> "2026-10-01" for <input type="date">
export function toDateInput(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

// ISO -> local "2026-10-01T08:00" for <input type="datetime-local">
export function toDateTimeInput(value) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function todayInput() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function oxygenDuration(begin, end) {
  if (!begin || !end) return null;
  const hours = Math.round((new Date(end) - new Date(begin)) / 3600000);
  if (Number.isNaN(hours) || hours < 0) return null;
  const d = Math.floor(hours / 24);
  const h = hours % 24;
  return `${d} day${d === 1 ? "" : "s"} ${h} hr${h === 1 ? "" : "s"}`;
}

export function calcPMA(dob, gaWeeks, gaDays, examDate) {
  if (!dob || gaWeeks == null || gaWeeks === "" || !examDate) return null;
  const ageDays = Math.floor((new Date(examDate) - new Date(dob)) / DAY);
  if (Number.isNaN(ageDays) || ageDays < 0) return null;
  const total = Number(gaWeeks) * 7 + (Number(gaDays) || 0) + ageDays;
  return { weeks: Math.floor(total / 7), days: total % 7 };
}

export function formatPMA(pma) {
  return pma ? `${pma.weeks}w ${pma.days}d` : "-";
}

export function ordinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function eyeSummary(eye) {
  if (!eye) return "-";
  const parts = [];
  if (eye.zone) parts.push(`Zone ${eye.zone}`);
  if (eye.stage) parts.push(`Stage ${eye.stage}`);
  if (eye.plus) parts.push(PLUS_LABELS[eye.plus]);
  return parts.length ? parts.join(" · ") : "-";
}

export function needsAttention(eye) {
  return Boolean(eye && (eye.plus === "plus" || ["3", "4A", "4B", "5"].includes(eye.stage)));
}

export function dueStatus(value) {
  if (!value) return null;
  const d = new Date(value);
  const target = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((target - today) / DAY);

  if (days < 0)
    return { label: `Overdue ${-days} day${days === -1 ? "" : "s"}`, className: "bg-red-100 text-red-700" };
  if (days === 0) return { label: "Exam due today", className: "bg-amber-100 text-amber-800" };
  if (days <= 7)
    return { label: `Exam in ${days} day${days === 1 ? "" : "s"}`, className: "bg-amber-100 text-amber-800" };
  return { label: `Next exam ${formatDate(value)}`, className: "bg-slate-100 text-slate-700" };
}