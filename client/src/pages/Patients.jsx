import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../api"; import ExportButton from "../components/ExportButton";
import { formatDate, dueStatus, eyeSummary } from "../utils/format";

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true);
      setError("");
      api(`/patients?search=${encodeURIComponent(search)}`)
        .then(setPatients)
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">My patients</h1>
          <p className="text-sm text-slate-500">
            {patients.length} {patients.length === 1 ? "baby" : "babies"}
          </p>
        </div>
        <div className="flex gap-2"><ExportButton /><Link to="/patients/new" className="btn btn-primary">+ New patient</Link></div>
      </div>

      <input className="input mb-4" placeholder="Search by name or hospital..."
        value={search} onChange={(e) => setSearch(e.target.value)} />

      {error && <div className="alert-error mb-4">{error}</div>}

      {loading ? (
        <p className="py-10 text-center text-slate-500">Loading...</p>
      ) : patients.length === 0 ? (
        <div className="card py-10 text-center">
          <p className="font-medium">{search ? "No patients match your search" : "No patients yet"}</p>
          {!search && (
            <p className="mt-1 text-sm text-slate-500">Click "+ New patient" to add the first baby.</p>
          )}
        </div>
      ) : (
        <ul className="space-y-3">
          {patients.map((p) => {
            const due = dueStatus(p.nextExamDate);
            return (
              <li key={p._id}>
                <Link to={`/patients/${p._id}`} className="card block transition hover:border-teal-600">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-lg font-semibold">{p.name}</div>
                      <div className="text-sm text-slate-500">
                        {[
                          p.hospitalName,
                          p.gender,
                          `Born ${formatDate(p.dob)}`,
                          `GA ${p.gestationalAgeWeeks}w${p.gestationalAgeDays ? ` ${p.gestationalAgeDays}d` : ""}`,
                          p.birthWeightGrams ? `${p.birthWeightGrams} g` : null,
                        ].filter(Boolean).join(" · ")}
                      </div>
                    </div>
                    {due && (
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${due.className}`}>
                        {due.label}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 border-t border-slate-100 pt-3 text-sm">
                    {p.lastExam ? (
                      <>
                        <span className="text-slate-500">
                          Last exam {formatDate(p.lastExam.date)} ({p.examCount} total):
                        </span>{" "}
                        <span className="font-medium">R</span> {eyeSummary(p.lastExam.rightEye)}{" "}
                        <span className="text-slate-300">|</span>{" "}
                        <span className="font-medium">L</span> {eyeSummary(p.lastExam.leftEye)}
                      </>
                    ) : (
                      <span className="text-slate-500">No exams yet</span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}