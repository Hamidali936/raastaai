import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Lock, ShieldCheck } from "lucide-react";
import { EASE } from "../motion";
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
    <motion.div
      className="mx-auto max-w-md py-4"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: EASE }}
    >
      <div className="text-center">
        <motion.span
          className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-600 text-white"
          initial={{ scale: 0.9, rotate: -6 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.1 }}
        >
          <Lock size={22} aria-hidden />
        </motion.span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink">Administrator sign in</h1>
        <p className="mt-1 text-sm text-muted">This area is for road-authority operators.</p>
      </div>

      <form onSubmit={submit} className="mt-6 space-y-4 rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="username" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="pw">Password</label>
          <input id="pw" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <button className="btn-primary h-11 min-h-11 w-full" disabled={busy}>
          {busy && <Loader2 className="animate-spin" size={16} aria-hidden />} Sign in
        </button>
      </form>

      <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
        <p className="flex items-center gap-1.5 font-semibold"><ShieldCheck size={13} aria-hidden /> Hackathon demo credentials</p>
        <p className="mt-1">Demo only — not production security.</p>
        <p className="mt-1.5">Email: <code className="rounded bg-amber-100 px-1 py-0.5">admin@raastaai.demo</code></p>
        <p>Password: <code className="rounded bg-amber-100 px-1 py-0.5">Admin@12345</code></p>
        <button
          type="button"
          className="mt-2 font-semibold underline underline-offset-2"
          onClick={() => { setEmail("admin@raastaai.demo"); setPassword("Admin@12345"); }}
        >
          Fill demo credentials
        </button>
      </div>
    </motion.div>
  );
}
