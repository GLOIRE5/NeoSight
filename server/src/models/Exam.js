import mongoose from "mongoose";

const blank = (v) => (v === "" ? undefined : v);

const eyeSchema = new mongoose.Schema(
  {
    iris: {
      wellDilated: { type: Boolean, default: false },
      smallPupil: { type: Boolean, default: false },
      vesselDilated: { type: Boolean, default: false },
    },
    vitreous: { type: String, enum: ["clear", "haze"], set: blank },
    anteriorComments: { type: String, trim: true },
    zone: { type: String, enum: ["I", "II", "III"], set: blank },
    stage: { type: String, enum: ["0", "1", "2", "3", "4A", "4B", "5"], set: blank },
    plus: { type: String, enum: ["no_plus", "pre_plus", "plus"], set: blank },
    otherComments: { type: String, trim: true },
  },
  { _id: false }
);

const pmaSchema = new mongoose.Schema({ weeks: Number, days: Number }, { _id: false });

const examSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    date: { type: Date, required: [true, "Exam date is required"] },
    pma: { type: pmaSchema, default: null },
    rightEye: { type: eyeSchema, default: () => ({}) },
    leftEye: { type: eyeSchema, default: () => ({}) },
    followUpPlan: { type: String, trim: true },
    nextExamDate: Date,
    examinerName: { type: String, trim: true },
  },
  { timestamps: true }
);

export default mongoose.model("Exam", examSchema);