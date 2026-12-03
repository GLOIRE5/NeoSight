import { Router } from "express";
import mongoose from "mongoose";
import Exam from "../models/Exam.js";
import Patient from "../models/Patient.js";
import { requireAuth } from "../middleware/auth.js";
import { calcPMA } from "../utils/pma.js";
import { clean, handleError } from "../utils/helpers.js";

const router = Router();
router.use(requireAuth);

async function findOwnExam(req, res) {
  const { examId } = req.params;
  const exam = mongoose.isValidObjectId(examId)
    ? await Exam.findOne({ _id: examId, owner: req.userId })
    : null;
  if (!exam) res.status(404).json({ message: "Exam not found" });
  return exam;
}

// PUT /api/exams/:examId
router.put("/:examId", async (req, res) => {
  try {
    const exam = await findOwnExam(req, res);
    if (!exam) return;
    exam.set(clean(req.body));
    const patient = await Patient.findOne({ _id: exam.patient, owner: req.userId });
    if (patient) {
      exam.pma = calcPMA(patient.dob, patient.gestationalAgeWeeks, patient.gestationalAgeDays, exam.date);
    }
    await exam.save();
    res.json(exam);
  } catch (err) {
    handleError(res, err);
  }
});

// DELETE /api/exams/:examId
router.delete("/:examId", async (req, res) => {
  try {
    const exam = await findOwnExam(req, res);
    if (!exam) return;
    await exam.deleteOne();
    res.json({ message: "Exam deleted" });
  } catch (err) {
    handleError(res, err);
  }
});

export default router;