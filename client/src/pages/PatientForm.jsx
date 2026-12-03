import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../api";
import { Check, Section } from "../components/FormBits";
import {
  RISK_FACTOR_LABELS, LOW_GA_WEEKS, LOW_BW_GRAMS,
  toDateInput, toDateTimeInput, todayInput, oxygenDuration,
} from "../utils/format";

const MANUAL_RISKS = [
  "rds", "sepsis", "poorWeightGain", "transfusion", "apneicAttacks",
  "asphyxia", "anemia", "pda", "ivh", "nec",
];
const OXYGEN_METHODS = [
  "Nasal cannula", "High-flow nasal cannula", "CPAP", "Head box", "Mechanical ventilation",
];
const emptyOxygen = { begin: "", end: "", method: "", blended: false };
const emptyForm = {
  name: "", hospitalName: "", dob: "", gender: "",
  gestationalAgeWeeks: "", gestationalAgeDays: "", birthWeightGrams: "",
  riskFactors: {}, oxygenProvided: false, oxygenIntervals: [], otherRiskFactors: "",
};

export default function PatientForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    api(`/patients/${id}`)
      .then(({ patient: p }) =>
        setForm({
          name: p.name || "",
          hospitalName: p.hospitalName || "",
          dob: toDateInput(p.dob),
          gender: p.gender || "",
          gestationalAgeWeeks: p.gestationalAgeWeeks ?? "",
          gestationalAgeDays: p.gestationalAgeDays ?? "",
          birthWeightGrams: p.birthWeightGrams ?? "",
          riskFactors: p.riskFactors || {},
          oxygenProvided: Boolean(p.riskFactors?.oxygenProvided),
          oxygenIntervals: (p.oxygenIntervals || []).map((o) => ({
            begin: toDateTimeInput(o.begin),
            end: toDateTimeInput(o.end),
            method: o.method || "",
            blended: Boolean(o.blended),
          })),
          otherRiskFactors: p.otherRiskFactors || "",
        })
      )
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value });
  const setRisk = (key, val) => setForm({ ...form, riskFactors: { ...form.riskFactors, [key]: val } });
  const setOxygen = (i, field, val) =>
    setForm({
      ...form,
      oxygenIntervals: form.oxygenIntervals.map((o, idx) => (idx === i ? { ...o, [field]: val } : o)),
    });

  const ga = form.gestationalAgeWeeks === "" ? null : Number(form.gestationalAgeWeeks);
  const bw = form.birthWeightGrams === "" ? null : Number(form.birthWeightGrams);
  const autoLowGA = ga != null && ga < LOW_GA_WEEKS;
  const autoLowBW = bw != null && bw < LOW_BW_GRAMS;

  function toggleOxygen(checked) {
    setForm({
      ...form,
      oxygenProvided: checked,
      oxygenIntervals: checked && form.oxygenIntervals.length === 0 ? [{ ...emptyOxygen }] : form.oxygenIntervals,
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const num = (v) => (v === "" || v == null ? null : Number(v));
    const oxygenIntervals = form.oxygenProvided
      ? form.oxygenIntervals
          .filter((o) => o.begin || o.end || o.method)
          .map((o) => ({
            begin: o.begin ? new Date(o.begin).toISOString() : null,
            end: o.end ? new Date(o.end).toISOString() : null,
            method: o.method,
            blended: o.blended,
          }))
      : [];

    if (oxygenIntervals.some((o) => o.begin && o.end && o.end < o.begin)) {
      return setError("An oxygen period ends before it begins. Please check the dates.");
    }

    const payload = {
      name: form.name,
      hospitalName: form.hospitalName,
      dob: form.dob,
      gender: form.gender,
      gestationalAgeWeeks: num(form.gestationalAgeWeeks),
      gestationalAgeDays: num(form.gestationalAgeDays) ?? 0,
      birthWeightGrams: num(form.birthWeightGrams),
      riskFactors: {
        ...form.riskFactors,
        lessThan35WeeksGA: autoLowGA,
        lowBirthWeight: autoLowBW,
        oxygenProvided: form.oxygenProvided,
      },
      otherRiskFactors: form.otherRiskFactors,
      oxygenIntervals,
    };

    setBusy(true);
    try {
      const saved = isEdit
        ? await api(`/patients/${id}`, { method: "PUT", body: payload })
        : await api("/patients", { method: "POST", body: payload });
      navigate(`/patients/${saved._id}`);
    } catch (err) {
      setError(err.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="py-10 text-center text-slate-500">Loading...</p>;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Link to={isEdit ? `/patients/${id}` : "/"} className="text-sm text-teal-700 hover:underline">
        &larr; Back
      </Link>
      <h1 className="text-2xl font-bold">{isEdit ? "Edit patient" : "New patient"}</h1>
      {error && <div className="alert-error">{error}</div>}

      <Section title="Baby details">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="name">Name *</label>
            <input id="name" className="input" value={form.name} onChange={set("name")} required />
          </div>
          <div>
            <label className="label" htmlFor="hospital">Hospital name</label>
            <input id="hospital" className="input" value={form.hospitalName} onChange={set("hospitalName")} />
          </div>
          <div>
            <label className="label" htmlFor="dob">Date of birth *</label>
            <input id="dob" type="date" className="input" max={todayInput()}
              value={form.dob} onChange={set("dob")} required />
          </div>
          <div>
            <label className="label" htmlFor="gender">Gender</label>
            <select id="gender" className="input" value={form.gender} onChange={set("gender")}>
              <option value="">-</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="bw">Birth weight (grams)</label>
            <input id="bw" type="number" inputMode="numeric" min="300" max="6000" className="input"
              value={form.birthWeightGrams} onChange={set("birthWeightGrams")} />
          </div>
          <div className="sm:col-span-2">
            <span className="label">Gestational age at birth *</span>
            <div className="flex items-center gap-2">
              <input type="number" inputMode="numeric" min="20" max="45" className="input w-24"
                aria-label="Weeks" value={form.gestationalAgeWeeks} onChange={set("gestationalAgeWeeks")} required />
              <span className="text-sm text-slate-600">weeks</span>
              <input type="number" inputMode="numeric" min="0" max="6" className="input w-20"
                aria-label="Days" value={form.gestationalAgeDays} onChange={set("gestationalAgeDays")} />
              <span className="text-sm text-slate-600">days</span>
            </div>
          </div>
        </div>
      </Section>

      <Section title="Risk factors">
        <div className="grid gap-1 sm:grid-cols-2">
          <Check label={RISK_FACTOR_LABELS.lessThan35WeeksGA} checked={autoLowGA} disabled
            hint="Ticked automatically from gestational age" />
          <Check label={RISK_FACTOR_LABELS.lowBirthWeight} checked={autoLowBW} disabled
            hint="Ticked automatically from birth weight" />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3">
          {MANUAL_RISKS.map((key) => (
            <Check key={key} label={RISK_FACTOR_LABELS[key]}
              checked={form.riskFactors[key]} onChange={(v) => setRisk(key, v)} />
          ))}
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <Check label="Oxygen provided?" checked={form.oxygenProvided} onChange={toggleOxygen} />

          {form.oxygenProvided && (
            <div className="mt-3 space-y-3">
              {form.oxygenIntervals.map((o, i) => {
                const duration = oxygenDuration(o.begin, o.end);
                return (
                  <div key={i} className="rounded-lg border border-slate-200 p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="font-medium">O2 interval {i + 1}</span>
                      <button type="button" className="text-sm text-red-600 hover:underline"
                        onClick={() => setForm({ ...form, oxygenIntervals: form.oxygenIntervals.filter((_, idx) => idx !== i) })}>
                        Remove
                      </button>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="label">Begin</label>
                        <input type="datetime-local" className="input" value={o.begin}
                          onChange={(e) => setOxygen(i, "begin", e.target.value)} />
                      </div>
                      <div>
                        <label className="label">End</label>
                        <input type="datetime-local" className="input" value={o.end}
                          onChange={(e) => setOxygen(i, "end", e.target.value)} />
                      </div>
                      <div>
                        <label className="label">Administration method</label>
                        <input className="input" list="oxygen-methods" value={o.method}
                          onChange={(e) => setOxygen(i, "method", e.target.value)} />
                      </div>
                      <div className="flex items-end">
                        <Check label="Blended?" checked={o.blended} onChange={(v) => setOxygen(i, "blended", v)} />
                      </div>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">
                      Duration: <span className="font-semibold">{duration || "-"}</span>
                    </p>
                  </div>
                );
              })}
              <button type="button" className="btn btn-secondary"
                onClick={() => setForm({ ...form, oxygenIntervals: [...form.oxygenIntervals, { ...emptyOxygen }] })}>
                + Add oxygen interval
              </button>
              <datalist id="oxygen-methods">
                {OXYGEN_METHODS.map((m) => <option key={m} value={m} />)}
              </datalist>
            </div>
          )}
        </div>

        <div className="mt-4">
          <label className="label" htmlFor="others">Others (specify)</label>
          <input id="others" className="input" value={form.otherRiskFactors} onChange={set("otherRiskFactors")} />
        </div>
      </Section>

      <div className="flex justify-end gap-2">
        <Link to={isEdit ? `/patients/${id}` : "/"} className="btn btn-secondary">Cancel</Link>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Saving..." : isEdit ? "Save changes" : "Save patient"}
        </button>
      </div>
    </form>
  );
}