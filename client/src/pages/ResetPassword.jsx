import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { api } from "../api";
import AuthShell from "../components/AuthShell";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState(token ? "" : "This reset link is invalid. Please request a new one.");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Password must be at least 8 characters");
    if (password !== confirm) return setError("Passwords do not match");
    setBusy(true);
    try {
      await api("/auth/reset-password", { method: "POST", body: { token, password } });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Choose a new password">
      {done ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800">
            Your password has been changed. You can now log in.
          </div>
          <Link to="/login" className="btn btn-primary w-full">Log in</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && <div className="alert-error">{error}</div>}
          <div>
            <label className="label" htmlFor="password">New password</label>
            <input id="password" type="password" className="input" autoComplete="new-password"
              value={password} onChange={(e) => setPassword(e.target.value)} required disabled={!token} />
            <p className="mt-1 text-xs text-slate-500">At least 8 characters</p>
          </div>
          <div>
            <label className="label" htmlFor="confirm">Confirm new password</label>
            <input id="confirm" type="password" className="input" autoComplete="new-password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)} required disabled={!token} />
          </div>
          <button className="btn btn-primary w-full" disabled={busy || !token}>
            {busy ? "Saving..." : "Change password"}
          </button>
          <p className="text-center text-sm">
            <Link to="/forgot-password" className="font-semibold text-teal-700 hover:underline">Request a new link</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}