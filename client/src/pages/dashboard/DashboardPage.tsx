import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { listProjects, createProject } from "../../api/projects";
import { acceptInvite, listInvites } from "../../api/invites";
import { getApiErrorMessage } from "../../utils/apiError";
import type { ProjectSummary } from "../../types/api";
import type { InviteItem } from "../../types/api";

export function DashboardPage() {
  const navigate = useNavigate();
  const [owned, setOwned] = useState<ProjectSummary[]>([]);
  const [shared, setShared] = useState<ProjectSummary[]>([]);
  const [invites, setInvites] = useState<InviteItem[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const [p, i] = await Promise.all([listProjects(), listInvites()]);
      setOwned(p.owned);
      setShared(p.shared);
      setInvites(i.invites);
    } catch (e) {
      console.error(e);
      setError(getApiErrorMessage(e, "Could not load dashboard"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const onCreate = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!name.trim()) return;
    try {
      const { project } = await createProject(name.trim());
      setName("");
      navigate(`/projects/${project.id}`);
    } catch (e) {
      console.error(e);
      setError(getApiErrorMessage(e, "Could not create project"));
    }
  };

  const onAccept = async (inviteId: string) => {
    try {
      const res = await acceptInvite(inviteId);
      await load();
      navigate(`/projects/${res.projectId}`);
    } catch (e) {
      console.error(e);
      setError(getApiErrorMessage(e, "Could not accept invite"));
    }
  };

  if (loading) {
    return <p className="text-slate-400">Loading projects…</p>;
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-white">Dashboard</h1>
        <p className="mt-2 text-slate-400">Open a project to manage files, invites, and collaborative editing.</p>
      </div>

      {error && <p className="text-sm text-red-300">{error}</p>}

      {invites.length > 0 && (
        <section className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-amber-200">Pending invites</h2>
          <ul className="mt-3 space-y-2">
            {invites.map((inv) => (
              <li key={inv.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/60 px-3 py-2 text-sm">
                <span>
                  Invitation to project{" "}
                  <code className="rounded bg-slate-900 px-1 py-0.5 text-xs text-sky-300">{inv.projectId}</code>{" "}
                  <span className="text-slate-500">({inv.email})</span>
                </span>
                <button type="button" className="rounded-md bg-amber-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400" onClick={() => onAccept(inv.id)}>
                  Accept
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="rounded-xl border border-slate-800 bg-slate-900/30 p-6">
        <h2 className="text-lg font-semibold text-white">Create project</h2>
        <form className="mt-4 flex flex-col gap-3 sm:flex-row" onSubmit={onCreate}>
          <input
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm outline-none ring-sky-500 focus:ring-2"
            placeholder="Project name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <button type="submit" className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500">
            New project
          </button>
        </form>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-white">Your projects</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {owned.length === 0 && <p className="text-sm text-slate-500">No owned projects yet.</p>}
          {owned.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-white">Shared with you</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {shared.length === 0 && <p className="text-sm text-slate-500">No shared projects yet.</p>}
          {shared.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
        </div>
      </section>
    </div>
  );
}

function ProjectCard({ project }: { project: ProjectSummary }) {
  return (
    <Link
      to={`/projects/${project.id}`}
      className="block rounded-xl border border-slate-800 bg-slate-900/40 p-4 transition hover:border-sky-600/50 hover:bg-slate-900"
    >
      <h3 className="text-lg font-medium text-white">{project.name}</h3>
      <p className="mt-1 text-xs text-slate-400">Owner · {project.ownerName}</p>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-400">
        <span>{project.fileCount} files</span>
        <span>{project.collaboratorCount} members</span>
        <span>Updated {new Date(project.updatedAt).toLocaleString()}</span>
      </div>
    </Link>
  );
}
