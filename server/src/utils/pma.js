// PMA = gestational age at birth + age since birth
export function calcPMA(dob, gaWeeks, gaDays, examDate) {
  if (!dob || gaWeeks == null || !examDate) return null;
  const DAY = 24 * 60 * 60 * 1000;
  const ageDays = Math.floor((new Date(examDate) - new Date(dob)) / DAY);
  if (Number.isNaN(ageDays) || ageDays < 0) return null;
  const total = gaWeeks * 7 + (gaDays || 0) + ageDays;
  return { weeks: Math.floor(total / 7), days: total % 7 };
}