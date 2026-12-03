import { useState } from "react";
import { Link } from "react-router";
import { api } from "../api";
import AuthShell from "../components/AuthShell";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await api("/auth/forgot-password", { method: "POST", body: { email } });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Forgot your password?">
      {sent ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
            If an account exists for <strong>{email}</strong>, we have sent a link to reset your password.
            It expires in 1 hour. Check your spam folder too.
          </div>
          <Link to="/login" className="btn btn-secondary w-full">Back to log in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-slate-600">Enter your email and we will send you a link to choose a new password.</p>
          {error && <div className="alert-error">{error}</div>}
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input id="email" type="email" className="input" autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <button className="btn btn-primary w-full" disabled={busy}>
            {busy ? "Sending..." : "Send reset link"}
          </button>
          <p className="text-center text-sm">
            <Link to="/login" className="font-semibold text-teal-700 hover:underline">Back to log in</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}