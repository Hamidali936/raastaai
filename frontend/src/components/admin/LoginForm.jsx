import { useState } from "react";
import { Loader2, Lock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { errorMessage } from "../../services/api";

export default function LoginForm() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email.trim(), password);
    } catch (err) {
      setError(errorMessage(err, "Login failed."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <form onSubmit={submit} className="card space-y-4">
        <h1 className="flex items-center gap-2 text-xl font-bold text-navy-900"><Lock size={20} /> Administrator login</h1>
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div><label className="label" htmlFor="pw">Password</label><input id="pw" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        {error && <p className="text-sm text-critical" role="alert">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy && <Loader2 className="animate-spin" size={16} />} Sign in</button>
        <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
          <p className="font-semibold">Hackathon demo credentials (demo only, not production security)</p>
          <p className="mt-1">Email: <code>admin@raastaai.demo</code><br />Password: <code>Admin@12345</code></p>
          <button type="button" className="mt-2 font-semibold underline" onClick={() => { setEmail("admin@raastaai.demo"); setPassword("Admin@12345"); }}>Fill demo credentials</button>
        </div>
      </form>
    </div>
  );
}
