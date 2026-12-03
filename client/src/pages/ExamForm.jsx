import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { Check, Section, Segmented } from "../components/FormBits";
import {
  IRIS_LABELS, calcPMA, formatPMA, ordinal, toDateInput, todayInput, addDays, needsAttention,
} from "../utils/format";

const ZONES = ["I", "II", "III"].map((z) => ({ value: z, label: z }));
const STAGES = ["0", "1", "2", "3", "4A", "4B", "5"].map((s) => ({ value: s, label: s }));
const PLUS = [
  { value: "no_plus", label: "No plus" },
  { value: "pre_plus", label: "Pre-plus" },
  { value: "plus", label: "Plus" },
];
const VITREOUS = [
  { value: "clear", label: "Clear" },
  { value: "haze", label: "Haze" },
];

const emptyEye = () => ({
  iris: { wellDilated: false, smallPupil: false, vesselDilated: false },
  vitreous: "", anteriorComments: "", zone: "", stage: "", plus: "", otherComments: "",
});

function normEye(eye = {}) {
  const base = emptyEye();
  const filled = Object.fromEntries(Object.entries(eye).filter(([, v]) => v != null));
  return { ...base, ...filled, iris: { ...base.iris, ...(eye.iris || {}) } };
}

function EyeForm({ title, eye, onChange, action }) {
  const set = (field, val) => onChange({ ...eye, [field]: val });
  const setIris = (key, val) => onChange({ ...eye, iris: { ...eye.iris, [key]: val } });

  return (
    <div className={`card space-y-4 ${needsAttention(eye) ? "border-red-300" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {needsAttention(eye) && (
        <div className="alert-error">Plus disease or stage 3+ recorded. This eye needs review.</div>
      )}
      <div>
        <span className="label">Zone</span>
        <Segmented options={ZONES} value={eye.zone} onChange={(v) => set("zone", v)} />
      </div>
      <div>
        <span className="label">Stage</span>
        <Segmented options={STAGES} value={eye.stage} onChange={(v) => set("stage", v)} />
      </div>
      <div>
        <span className="label">Plus disease</span>
        <Segmented options={PLUS} value={eye.plus} onChange={(v) => set("plus", v)} />
      </div>
      <div className="border-t border-slate-100 pt-3">
        <span className="label">Iris</span>
        <div className="grid gap-1 sm:grid-cols-3">
          {Object.entries(IRIS_LABELS).map(([key, label]) => (
            <Check key={key} label={label} checked={eye.iris[key]} onChange={(v) => setIris(key, v)} />
          ))}
        </div>
      </div>
      <div>
        <span className="label">Vitreous</span>
        <Segmented options={VITREOUS} value={eye.vitreous} onChange={(v) => set("vitreous", v)} />
      </div>
      <div>
        <label className="label">Anterior segment other comments</label>
        <textarea className="input min-h-[70px]" value={eye.anteriorComments}
          onChange={(e) => set("anteriorComments", e.target.value)} />
      </div>
      <div>
        <label className="label">Other comments</label>
        <textarea className="input min-h-[70px]" value={eye.otherComments}
          onChange={(e) => set("otherComments", e.target.value)} />
      </div>
    </div>
  );
}

export default function ExamForm() {
  const { id, examId } = useParams();
  const isEdit = Boolean(examId);
  const navigate = useNavigate();
  const { user } = useAuth();

  const [patient, setPatient] = useState(null);
  const [examNumber, setExamNumber] = useState(1);
  const [form, setForm] = useState({
    date: todayInput(),
    rightEye: emptyEye(),
    leftEye: emptyEye(),
    followUpPlan: "",
    nextExamDate: "",
    examinerName: user?.name || "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/patients/${id}`)
      .then(({ patient, exams }) => {
        setPatient(patient);
        if (!isEdit) {
          setExamNumber(exams.length + 1);
          return;
        }
        const index = exams.findIndex((e) => e._id === examId);
        if (index === -1) {
          setError("Exam not found");
          return;
        }
        const ex = exams[index];
        setExamNumber(index + 1);
        setForm({
          date: toDateInput(ex.date),
          rightEye: normEye(ex.rightEye),
          leftEye: normEye(ex.leftEye),
          followUpPlan: ex.followUpPlan || "",
          nextExamDate: toDateInput(ex.nextExamDate),
          examinerName: ex.examinerName || "",
        });
      })
      .catch((err) => setError(err.message));
  }, [id, examId, isEdit]);

  const pma = patient
    ? calcPMA(patient.dob, patient.gestationalAgeWeeks, patient.gestationalAgeDays, form.date)
    : null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const payload = { ...form, nextExamDate: form.nextExamDate || null };
    setBusy(true);
    try {
      if (isEdit) await api(`/exams/${examId}`, { method: "PUT", body: payload });
      else await api(`/patients/${id}/exams`, { method: "POST", body: payload });
      navigate(`/patients/${id}`);
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  }

  if (!patient && !error) return <p className="py-10 text-center text-slate-500">Loading...</p>;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Link to={`/patients/${id}`} className="text-sm text-teal-700 hover:underline">&larr; Back to patient</Link>
      <div>
        <h1 className="text-2xl font-bold">{ordinal(examNumber)} ROP exam</h1>
        {patient && <p className="text-slate-500">{patient.name}</p>}
      </div>
      {error && <div className="alert-error">{error}</div>}

      <Section title="Exam details">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="date">Date *</label>
            <input id="date" type="date" className="input" value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })} required />
          </div>
          <div>
            <span className="label">PMA (automatic)</span>
            <div className="input bg-slate-50 font-semibold">{formatPMA(pma)}</div>
          </div>
          <div>
            <label className="label" htmlFor="examiner">Examiner name</label>
            <input id="examiner" className="input" value={form.examinerName}
              onChange={(e) => setForm({ ...form, examinerName: e.target.value })} />
          </div>
        </div>
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <EyeForm title="Right eye (R)" eye={form.rightEye}
          onChange={(eye) => setForm((f) => ({ ...f, rightEye: eye }))} />
        <EyeForm title="Left eye (L)" eye={form.leftEye}
          onChange={(eye) => setForm((f) => ({ ...f, leftEye: eye }))}
          action={
            <button type="button" className="text-sm font-medium text-teal-700 hover:underline"
              onClick={() => setForm((f) => ({ ...f, leftEye: structuredClone(f.rightEye) }))}>
              Same as right eye
            </button>
          } />
      </div>

      <Section title="Follow-up">
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="plan">Follow-up plan</label>
            <textarea id="plan" className="input min-h-[80px]" value={form.followUpPlan}
              onChange={(e) => setForm({ ...form, followUpPlan: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="next">Next exam date</label>
            <div className="flex flex-wrap items-center gap-2">
              <input id="next" type="date" className="input w-auto" value={form.nextExamDate}
                onChange={(e) => setForm({ ...form, nextExamDate: e.target.value })} />
              {[1, 2, 3].map((w) => (
                <button type="button" key={w} className="btn btn-secondary px-3 py-2"
                  onClick={() => form.date && setForm({ ...form, nextExamDate: addDays(form.date, w * 7) })}>
                  +{w} week{w > 1 ? "s" : ""}
                </button>
              ))}
            </div>
          </div>
        </div>
      </Section>

      <div className="flex justify-end gap-2 pb-6">
        <Link to={`/patients/${id}`} className="btn btn-secondary">Cancel</Link>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Saving..." : isEdit ? "Save changes" : "Save exam"}
        </button>
      </div>
    </form>
  );
}