import { Link, NavLink } from "react-router-dom";
import { useAuthStore } from "../../store/authStore";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${isActive ? "bg-slate-800 text-white" : "text-slate-300 hover:bg-slate-900 hover:text-white"}`;

export function Navbar() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  return (
    <header className="border-b border-slate-800 bg-slate-950/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link to="/dashboard" className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-sm font-bold">CG</span>
          OneLock Artboard
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          <NavLink to="/dashboard" className={linkClass}>
            Dashboard
          </NavLink>
          <NavLink to="/settings" className={linkClass}>
            Settings
          </NavLink>
        </nav>
        <div className="flex items-center gap-3 text-sm text-slate-300">
          <span className="hidden sm:inline">{user?.name}</span>
          <button type="button" className="rounded-md border border-slate-700 px-3 py-1.5 hover:bg-slate-900" onClick={() => logout()}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
