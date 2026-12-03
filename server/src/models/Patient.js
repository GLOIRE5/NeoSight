import mongoose from "mongoose";
import { LOW_GA_WEEKS, LOW_BW_GRAMS } from "../config/thresholds.js";

const blank = (v) => (v === "" ? undefined : v);

export const RISK_FACTORS = [
  "lessThan35WeeksGA", "lowBirthWeight", "rds", "sepsis", "poorWeightGain",
  "transfusion", "apneicAttacks", "asphyxia", "anemia", "pda", "ivh", "nec",
  "oxygenProvided",
];

const oxygenSchema = new mongoose.Schema(
  {
    begin: Date,
    end: Date,
    method: { type: String, trim: true },
    blended: { type: Boolean, default: false },
  },
  { _id: false }
);

const patientSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: [true, "Baby's name is required"], trim: true },
    hospitalName: { type: String, trim: true },
    dob: { type: Date, required: [true, "Date of birth is required"] },
    gender: { type: String, enum: ["Male", "Female"], set: blank },
    gestationalAgeWeeks: {
      type: Number, min: 20, max: 45,
      required: [true, "Gestational age is required"],
    },
    gestationalAgeDays: { type: Number, min: 0, max: 6, default: 0 },
    birthWeightGrams: { type: Number, min: 300, max: 6000 },
    riskFactors: Object.fromEntries(
      RISK_FACTORS.map((k) => [k, { type: Boolean, default: false }])
    ),
    otherRiskFactors: { type: String, trim: true },
    oxygenIntervals: [oxygenSchema],
  },
  { timestamps: true }
);

// Tick the automatic risk factors from the numbers
patientSchema.pre("validate", function () {
  if (this.gestationalAgeWeeks != null)
    this.set("riskFactors.lessThan35WeeksGA", this.gestationalAgeWeeks < LOW_GA_WEEKS);
  if (this.birthWeightGrams != null)
    this.set("riskFactors.lowBirthWeight", this.birthWeightGrams < LOW_BW_GRAMS);
  if (this.oxygenIntervals && this.oxygenIntervals.length > 0)
    this.set("riskFactors.oxygenProvided", true);
});

export default mongoose.model("Patient", patientSchema);