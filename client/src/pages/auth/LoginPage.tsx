import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom";
import { login } from "../../api/auth";
import { useAuthStore } from "../../store/authStore";
import { getApiErrorMessage } from "../../utils/apiError";
import { GoogleSignInSection } from "../../components/auth/GoogleSignInSection";
import type { AuthUser } from "../../types/user";

export function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const token = useAuthStore((s) => s.token);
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
      const { token: t, user } = await login({ email, password });
      setAuth(t, user);
      navigate("/dashboard", { replace: true });
    } catch (e) {
      const msg = getApiErrorMessage(e, "Invalid email or password");
      const is401 = axios.isAxiosError(e) && e.response?.status === 401;
      setError(is401 ? "Invalid email or password" : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-4 text-slate-100">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/40 p-8 shadow-xl shadow-slate-950/50">
        <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
        <p className="mt-2 text-sm text-slate-400">Collaborative Graphics Editor prototype</p>
        <form className="mt-8 space-y-4" onSubmit={onSubmit}>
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
            <label className="block text-xs font-medium text-slate-400">Password</label>
            <input
              type="password"
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none ring-sky-500 focus:ring-2"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          {error && <p className="text-sm text-red-300">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="mt-6">
          <p className="text-center text-xs text-slate-500">or continue with Google</p>
          <div id="googleSignInButtonLogin" className="mt-4 flex justify-center" />
          <GoogleSignInSection
            containerId="googleSignInButtonLogin"
            onSuccess={onGoogleSuccess}
            onError={onGoogleError}
            setBusy={setLoading}
          />
        </div>
        <p className="mt-8 text-center text-sm text-slate-400">
          No account?{" "}
          <Link className="text-sky-400 hover:underline" to="/signup">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
