import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { signup } from "../../api/auth";
import { useAuthStore } from "../../store/authStore";
import type { AuthUser } from "../../types/user";
import { getApiErrorMessage } from "../../utils/apiError";
import { GoogleSignInSection } from "../../components/auth/GoogleSignInSection";

export function SignupPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const token = useAuthStore((s) => s.token);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) navigate("/dashboard", { replace: true });
  }, [token, navigate]);

  const onGoogleSuccess = useCallback(
    (t: string, user: AuthUser) => {
      setAuth(t, user);
      navigate("/dashboard", { replace: true });
    },
    [setAuth, navigate]
  );

  const onGoogleError = useCallback((m: string) => setError(m), []);

  const onSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { token: t, user } = await signup({ name, email, password });
      setAuth(t, user);
      navigate("/dashboard", { replace: true });
    } catch (e) {
      setError(getApiErrorMessage(e, "Could not create account."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/40 p-8 shadow-xl shadow-slate-950/50">
        <h1 className="text-2xl font-semibold tracking-tight">Create account</h1>
        <p className="mt-2 text-sm text-slate-400">Start a collaborative design workspace</p>
        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
          <div>
            <label className="block text-xs font-medium text-slate-400">Name</label>
            <input
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none ring-sky-500 focus:ring-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Email</label>
            <input
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none ring-sky-500 focus:ring-2"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-400">Password (min 6)</label>
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none ring-sky-500 focus:ring-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              minLength={6}
              required
            />
          </div>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {loading ? "Creating…" : "Sign up"}
          </button>
        </form>
        <div className="mt-6">
          <p className="text-center text-xs text-slate-500">or sign up with Google</p>
          <div id="googleSignInButtonSignup" className="mt-4 flex justify-center" />
          <GoogleSignInSection
            containerId="googleSignInButtonSignup"
            onSuccess={onGoogleSuccess}
            onError={onGoogleError}
            setBusy={setLoading}
          />
        </div>
        <p className="mt-8 text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link className="text-sky-400 hover:underline" to="/login">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
