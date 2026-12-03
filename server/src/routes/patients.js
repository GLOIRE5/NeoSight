import { Router } from "express";
import mongoose from "mongoose";
import Patient from "../models/Patient.js";
import Exam from "../models/Exam.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { calcPMA } from "../utils/pma.js";
import { clean, escapeRegex, handleError } from "../utils/helpers.js";

const router = Router();
router.use(requireAuth);

async function findOwnPatient(req, res) {
  const { id } = req.params;
  const patient = mongoose.isValidObjectId(id)
    ? await Patient.findOne({ _id: id, owner: req.userId })
    : null;
  if (!patient) res.status(404).json({ message: "Patient not found" });
  return patient;
}

// GET /api/patients?search=  -> list with last exam summary
router.get("/", async (req, res) => {
  try {
    const filter = { owner: req.userId };
    const search = String(req.query.search || "").trim();
    if (search) {
      const rx = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: rx }, { hospitalName: rx }];
    }
    const patients = await Patient.find(filter).sort({ updatedAt: -1 }).lean();
    const exams = await Exam.find({
      owner: req.userId,
      patient: { $in: patients.map((p) => p._id) },
    }).sort({ date: -1 }).lean();

    const summary = {};
    for (const e of exams) {
      const key = e.patient.toString();
      if (!summary[key]) summary[key] = { examCount: 0, lastExam: e };
      summary[key].examCount++;
    }

    res.json(
      patients.map((p) => {
        const s = summary[p._id.toString()];
        return {
          ...p,
          examCount: s ? s.examCount : 0,
          lastExam: s ? s.lastExam : null,
          nextExamDate: s ? s.lastExam.nextExamDate || null : null,
        };
      })
    );
  } catch (err) {
    handleError(res, err);
  }
});

// POST /api/patients
router.post("/", async (req, res) => {
  try {
    const patient = await Patient.create({ ...clean(req.body), owner: req.userId });
    res.status(201).json(patient);
  } catch (err) {
    handleError(res, err);
  }
});

// GET /api/patients/:id  -> patient + all exams
router.get("/:id", async (req, res) => {
  try {
    const patient = await findOwnPatient(req, res);
    if (!patient) return;
    const exams = await Exam.find({ patient: patient._id, owner: req.userId }).sort({ date: 1 });
    res.json({ patient, exams });
  } catch (err) {
    handleError(res, err);
  }
});

// PUT /api/patients/:id
router.put("/:id", async (req, res) => {
  try {
    const patient = await findOwnPatient(req, res);
    if (!patient) return;
    patient.set(clean(req.body));
    await patient.save();

    // DOB or GA may have changed -> recalculate PMA on every exam
    const exams = await Exam.find({ patient: patient._id, owner: req.userId });
    for (const exam of exams) {
      exam.pma = calcPMA(patient.dob, patient.gestationalAgeWeeks, patient.gestationalAgeDays, exam.date);
      await exam.save();
    }
    res.json(patient);
  } catch (err) {
    handleError(res, err);
  }
});

// DELETE /api/patients/:id  (also deletes their exams)
router.delete("/:id", async (req, res) => {
  try {
    const patient = await findOwnPatient(req, res);
    if (!patient) return;
    await Exam.deleteMany({ patient: patient._id, owner: req.userId });
    await patient.deleteOne();
    res.json({ message: "Patient deleted" });
  } catch (err) {
    handleError(res, err);
  }
});

// POST /api/patients/:id/exams  -> add an exam
router.post("/:id/exams", async (req, res) => {
  try {
    const patient = await findOwnPatient(req, res);
    if (!patient) return;

    const data = clean(req.body);
    if (!data.examinerName) {
      const user = await User.findById(req.userId);
      data.examinerName = user ? user.name : undefined;
    }

    const exam = new Exam({ ...data, owner: req.userId, patient: patient._id });
    exam.pma = calcPMA(patient.dob, patient.gestationalAgeWeeks, patient.gestationalAgeDays, exam.date);
    await exam.save();

    patient.set("updatedAt", new Date());
    await patient.save();

    res.status(201).json(exam);
  } catch (err) {
    handleError(res, err);
  }
});

export default router;