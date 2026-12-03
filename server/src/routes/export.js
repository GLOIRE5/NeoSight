import { Router } from "express";
import ExcelJS from "exceljs";
import Patient, { RISK_FACTORS } from "../models/Patient.js";
import Exam from "../models/Exam.js";
import { requireAuth } from "../middleware/auth.js";
import { handleError } from "../utils/helpers.js";

const router = Router();
router.use(requireAuth);

const RISK_LABELS = {
  lessThan35WeeksGA: "<35 weeks GA", lowBirthWeight: "Low birth weight", rds: "RDS",
  sepsis: "Sepsis", poorWeightGain: "Poor weight gain", transfusion: "Transfusion",
  apneicAttacks: "Apneic attacks", asphyxia: "Asphyxia", anemia: "Anemia", pda: "PDA",
  ivh: "IVH", nec: "NEC", oxygenProvided: "Oxygen provided",
};
const PLUS = { no_plus: "No plus", pre_plus: "Pre-plus", plus: "Plus" };
const IRIS = { wellDilated: "Well dilated", smallPupil: "Small pupil", vesselDilated: "Vessel dilated" };
const VITREOUS = { clear: "Clear", haze: "Haze" };

function safeTimeZone(tz) {
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: tz });
    return tz;
  } catch {
    return "UTC";
  }
}

function oxygenText(o, tz) {
  const fmt = (d) =>
    d ? new Date(d).toLocaleString("en-GB", { timeZone: tz, dateStyle: "medium", timeStyle: "short" }) : "?";
  let duration = "";
  if (o.begin && o.end) {
    const h = Math.round((new Date(o.end) - new Date(o.begin)) / 3600000);
    if (h >= 0) duration = ` | ${Math.floor(h / 24)}d ${h % 24}h`;
  }
  return `${fmt(o.begin)} -> ${fmt(o.end)}${o.method ? ` | ${o.method}` : ""} | Blended: ${o.blended ? "Yes" : "No"}${duration}`;
}

function eyeColumns(prefix) {
  return [
    { header: `${prefix} Zone`, key: `${prefix}zone`, width: 8 },
    { header: `${prefix} Stage`, key: `${prefix}stage`, width: 8 },
    { header: `${prefix} Plus`, key: `${prefix}plus`, width: 10 },
    { header: `${prefix} Iris`, key: `${prefix}iris`, width: 22 },
    { header: `${prefix} Vitreous`, key: `${prefix}vitreous`, width: 10 },
    { header: `${prefix} Anterior segment comments`, key: `${prefix}anterior`, width: 28 },
    { header: `${prefix} Other comments`, key: `${prefix}other`, width: 28 },
  ];
}

function eyeValues(prefix, eye = {}) {
  return {
    [`${prefix}zone`]: eye.zone || "",
    [`${prefix}stage`]: eye.stage || "",
    [`${prefix}plus`]: PLUS[eye.plus] || "",
    [`${prefix}iris`]: Object.entries(IRIS).filter(([k]) => eye.iris?.[k]).map(([, l]) => l).join(", "),
    [`${prefix}vitreous`]: VITREOUS[eye.vitreous] || "",
    [`${prefix}anterior`]: eye.anteriorComments || "",
    [`${prefix}other`]: eye.otherComments || "",
  };
}

function styleHeader(ws) {
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F766E" } };
  row.alignment = { vertical: "middle", wrapText: true };
  row.height = 32;
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

// GET /api/export/excel?tz=Africa/Kigali
router.get("/excel", async (req, res) => {
  try {
    const tz = safeTimeZone(String(req.query.tz || "UTC"));
    const patients = await Patient.find({ owner: req.userId }).sort({ name: 1 }).lean();
    const exams = await Exam.find({ owner: req.userId }).sort({ date: 1 }).lean();

    const examsByPatient = {};
    for (const e of exams) {
      const key = e.patient.toString();
      (examsByPatient[key] ||= []).push(e);
    }

    const wb = new ExcelJS.Workbook();
    wb.creator = "NeoSight";
    wb.created = new Date();

    // ----- Patients sheet -----
    const ps = wb.addWorksheet("Patients");
    ps.columns = [
      { header: "Name", key: "name", width: 24 },
      { header: "Hospital", key: "hospital", width: 20 },
      { header: "Date of birth", key: "dob", width: 14, style: { numFmt: "dd/mm/yyyy" } },
      { header: "Gender", key: "gender", width: 10 },
      { header: "GA weeks", key: "gaw", width: 10 },
      { header: "GA days", key: "gad", width: 9 },
      { header: "Birth weight (g)", key: "bw", width: 14 },
      ...RISK_FACTORS.map((k) => ({ header: RISK_LABELS[k], key: k, width: 12 })),
      { header: "Other risk factors", key: "other", width: 24 },
      { header: "Oxygen intervals", key: "oxygen", width: 70 },
      { header: "Number of exams", key: "examCount", width: 10 },
    ];
    for (const p of patients) {
      ps.addRow({
        name: p.name,
        hospital: p.hospitalName || "",
        dob: p.dob ? new Date(p.dob) : null,
        gender: p.gender || "",
        gaw: p.gestationalAgeWeeks,
        gad: p.gestationalAgeDays || 0,
        bw: p.birthWeightGrams ?? "",
        ...Object.fromEntries(RISK_FACTORS.map((k) => [k, p.riskFactors?.[k] ? "Yes" : "No"])),
        other: p.otherRiskFactors || "",
        oxygen: (p.oxygenIntervals || []).map((o) => oxygenText(o, tz)).join("\n"),
        examCount: (examsByPatient[p._id.toString()] || []).length,
      });
    }
    styleHeader(ps);

    // ----- Exams sheet -----
    const es = wb.addWorksheet("Exams");
    es.columns = [
      { header: "Patient", key: "patient", width: 24 },
      { header: "Hospital", key: "hospital", width: 20 },
      { header: "Exam #", key: "number", width: 8 },
      { header: "Date", key: "date", width: 12, style: { numFmt: "dd/mm/yyyy" } },
      { header: "PMA", key: "pma", width: 9 },
      ...eyeColumns("R"),
      ...eyeColumns("L"),
      { header: "Follow-up plan", key: "plan", width: 30 },
      { header: "Next exam", key: "next", width: 12, style: { numFmt: "dd/mm/yyyy" } },
      { header: "Examiner", key: "examiner", width: 20 },
    ];
    for (const p of patients) {
      (examsByPatient[p._id.toString()] || []).forEach((e, i) => {
        es.addRow({
          patient: p.name,
          hospital: p.hospitalName || "",
          number: i + 1,
          date: e.date ? new Date(e.date) : null,
          pma: e.pma ? `${e.pma.weeks}w ${e.pma.days}d` : "",
          ...eyeValues("R", e.rightEye),
          ...eyeValues("L", e.leftEye),
          plan: e.followUpPlan || "",
          next: e.nextExamDate ? new Date(e.nextExamDate) : null,
          examiner: e.examinerName || "",
        });
      });
    }
    styleHeader(es);

    const today = new Date().toISOString().slice(0, 10);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", `attachment; filename="NeoSight-export-${today}.xlsx"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) {
    handleError(res, err);
  }
});

export default router;