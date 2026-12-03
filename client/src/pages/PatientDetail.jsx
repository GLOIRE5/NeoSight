import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { api } from "../api";
import {
  RISK_FACTOR_LABELS, PLUS_LABELS, IRIS_LABELS, VITREOUS_LABELS,
  formatDate, formatDateTime, formatPMA, oxygenDuration, ordinal, dueStatus, needsAttention,
} from "../utils/format";

const PLUS_STYLES = {
  no_plus: "bg-green-100 text-green-800",
  pre_plus: "bg-amber-100 text-amber-800",
  plus: "bg-red-100 text-red-700",
};

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-3 py-1 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className="text-right font-medium">{children}</span>
    </div>
  );
}

function EyeView({ title, eye = {} }) {
  const attention = needsAttention(eye);
  const iris = Object.entries(IRIS_LABELS).filter(([k]) => eye.iris?.[k]).map(([, l]) => l);
  return (
    <div className={`rounded-lg border p-3 ${attention ? "border-red-300 bg-red-50/60" : "border-slate-200"}`}>
      <div className="mb-2 flex items-center justify-between">
        <span className="font-semibold">{title}</span>
        {attention && (
          <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">Needs review</span>
        )}
      </div>
      <Row label="Zone">{eye.zone || "-"}</Row>
      <Row label="Stage">{eye.stage || "-"}</Row>
      <Row label="Plus">
        {eye.plus ? (
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${PLUS_STYLES[eye.plus]}`}>
            {PLUS_LABELS[eye.plus]}
          </span>
        ) : "-"}
      </Row>
      <Row label="Iris">{iris.length ? iris.join(", ") : "-"}</Row>
      <Row label="Vitreous">{VITREOUS_LABELS[eye.vitreous] || "-"}</Row>
      {eye.anteriorComments && (
        <p className="mt-2 text-sm"><span className="text-slate-500">Anterior segment: </span>{eye.anteriorComments}</p>
      )}
      {eye.otherComments && (
        <p className="mt-1 text-sm"><span className="text-slate-500">Other: </span>{eye.otherComments}</p>
      )}
    </div>
  );
}

function ExamCard({ exam, number, patientId, onDelete }) {
  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{ordinal(number)} ROP exam</h3>
          <p className="text-sm text-slate-500">
            {formatDate(exam.date)} · PMA {formatPMA(exam.pma)}
            {exam.examinerName ? ` · ${exam.examinerName}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          <Link to={`/patients/${patientId}/exams/${exam._id}/edit`} className="btn btn-secondary px-3 py-1.5">Edit</Link>
          <button onClick={() => onDelete(exam._id)} className="btn btn-secondary px-3 py-1.5 text-red-600">Delete</button>
        </div>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <EyeView title="Right eye (R)" eye={exam.rightEye} />
        <EyeView title="Left eye (L)" eye={exam.leftEye} />
      </div>
      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
        <p><span className="text-slate-500">Follow-up plan: </span>{exam.followUpPlan || "-"}</p>
        <p className="sm:text-right"><span className="text-slate-500">Next exam: </span>{formatDate(exam.nextExamDate)}</p>
      </div>
    </div>
  );
}

export default function PatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/patients/${id}`).then(setData).catch((err) => setError(err.message));
  }, [id]);

  async function deletePatient() {
    if (!window.confirm(`Delete ${data.patient.name} and all their exams? This cannot be undone.`)) return;
    try {
      await api(`/patients/${id}`, { method: "DELETE" });
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  async function deleteExam(examId) {
    if (!window.confirm("Delete this exam? This cannot be undone.")) return;
    try {
      await api(`/exams/${examId}`, { method: "DELETE" });
      setData({ ...data, exams: data.exams.filter((e) => e._id !== examId) });
    } catch (err) {
      setError(err.message);
    }
  }

  if (error) return <div className="alert-error">{error}</div>;
  if (!data) return <p className="py-10 text-center text-slate-500">Loading...</p>;

  const { patient: p, exams } = data;
  const risks = Object.entries(RISK_FACTOR_LABELS).filter(([k]) => p.riskFactors?.[k]).map(([, l]) => l);
  const lastExam = exams[exams.length - 1];
  const due = dueStatus(lastExam?.nextExamDate);

  return (
    <div className="space-y-4">
      <Link to="/" className="print-hidden text-sm text-teal-700 hover:underline">&larr; All patients</Link>

      <div className="card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold">{p.name}</h1>
            {due && (
              <span className={`mt-1 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${due.className}`}>
                {due.label}
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button onClick={() => window.print()} className="btn btn-secondary">Print</button> <Link to={`/patients/${id}/edit`} className="btn btn-secondary">Edit</Link>
            <button onClick={deletePatient} className="btn btn-secondary text-red-600">Delete</button>
          </div>
        </div>

        <div className="mt-4 grid gap-x-8 sm:grid-cols-2">
          <Row label="Hospital">{p.hospitalName || "-"}</Row>
          <Row label="Date of birth">{formatDate(p.dob)}</Row>
          <Row label="Gender">{p.gender || "-"}</Row>
          <Row label="Gestational age">
            {p.gestationalAgeWeeks} weeks{p.gestationalAgeDays ? ` ${p.gestationalAgeDays} days` : ""}
          </Row>
          <Row label="Birth weight">{p.birthWeightGrams ? `${p.birthWeightGrams} g` : "-"}</Row>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <h2 className="mb-2 font-semibold">Risk factors</h2>
          {risks.length ? (
            <div className="flex flex-wrap gap-2">
              {risks.map((r) => (
                <span key={r} className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800">{r}</span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">None recorded</p>
          )}
          {p.otherRiskFactors && <p className="mt-2 text-sm"><span className="text-slate-500">Others: </span>{p.otherRiskFactors}</p>}
        </div>

        {p.oxygenIntervals?.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <h2 className="mb-2 font-semibold">Oxygen</h2>
            <ul className="space-y-1 text-sm">
              {p.oxygenIntervals.map((o, i) => (
                <li key={i}>
                  <span className="font-medium">Interval {i + 1}:</span> {formatDateTime(o.begin)} &rarr; {formatDateTime(o.end)}
                  {o.method ? ` · ${o.method}` : ""} · Blended: {o.blended ? "Yes" : "No"}
                  {oxygenDuration(o.begin, o.end) ? ` · ${oxygenDuration(o.begin, o.end)}` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-2">
        <h2 className="text-xl font-bold">ROP exams</h2>
        <Link to={`/patients/${id}/exams/new`} className="btn btn-primary">+ Add exam</Link>
      </div>

      {exams.length === 0 ? (
        <div className="card py-8 text-center text-slate-500">No exams yet. Click "+ Add exam" to record the 1st ROP exam.</div>
      ) : (
        exams.map((exam, i) => (
          <ExamCard key={exam._id} exam={exam} number={i + 1} patientId={id} onDelete={deleteExam} />
        ))
      )}
    </div>
  );
}