import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { createFile, getProject, inviteToProject, patchProject } from "../../api/projects";
import type { DesignFileSummary, PendingInvite, ProjectMember } from "../../types/api";

export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const [projectName, setProjectName] = useState("");
  const [role, setRole] = useState<string>("");
  const [files, setFiles] = useState<DesignFileSummary[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [pendingInvites, setPendingInvites] = useState<PendingInvite[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newFileName, setNewFileName] = useState("Untitled");
  const [templateType, setTemplateType] = useState("blank");
  const [inviteEmail, setInviteEmail] = useState("");
  const [rename, setRename] = useState("");

  const load = async () => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getProject(projectId);
      setProjectName(data.project.name);
      setRename(data.project.name);
      setRole(data.project.role);
      setFiles(data.files);
      setMembers(data.members);
      setPendingInvites(data.pendingInvites);
    } catch (e) {
      console.error(e);
      setError("Could not load project");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [projectId]);

  const onCreateFile = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!projectId) return;
    try {
      const { file } = await createFile(projectId, { name: newFileName.trim() || "Untitled", templateType });
      navigate(`/projects/${projectId}/editor/${file.id}`);
    } catch (e) {
      console.error(e);
      setError("Could not create file");
    }
  };

  const onInvite = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!projectId) return;
    try {
      await inviteToProject(projectId, inviteEmail.trim().toLowerCase());
      setInviteEmail("");
      await load();
    } catch (e) {
      console.error(e);
      setError("Could not send invite");
    }
  };

  const onRename = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!projectId) return;
    try {
      await patchProject(projectId, rename.trim());
      await load();
    } catch (e) {
      console.error(e);
      setError("Could not rename project");
    }
  };

  if (!projectId) return <p className="text-slate-400">Invalid project</p>;
  if (loading) return <p className="text-slate-400">Loading…</p>;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link to="/dashboard" className="text-sm text-sky-400 hover:underline">
            ← Dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-semibold text-white">{projectName}</h1>
          <p className="mt-1 text-sm text-slate-400">Role: {role}</p>
        </div>
      </div>

      {error && <p className="text-sm text-red-300">{error}</p>}

      {role === "owner" && (
        <form className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-900/30 p-4 sm:flex-row sm:items-end" onSubmit={onRename}>
          <div className="flex-1">
            <label className="text-xs font-medium text-slate-400">Rename project</label>
            <input className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" value={rename} onChange={(e) => setRename(e.target.value)} />
          </div>
          <button type="submit" className="rounded-lg bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700">
            Save name
          </button>
        </form>
      )}

      <section className="rounded-xl border border-slate-800 bg-slate-900/30 p-6">
        <h2 className="text-lg font-semibold text-white">Files</h2>
        <ul className="mt-4 space-y-2">
          {files.map((f) => (
            <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-950/50 px-3 py-2 text-sm">
              <div>
                <p className="font-medium text-white">{f.name}</p>
                <p className="text-xs text-slate-500">
                  {f.templateType} · {f.width}×{f.height}px
                  {f.lockedByName && <span className="ml-2 text-amber-300">Locked by {f.lockedByName}</span>}
                </p>
              </div>
              <Link className="rounded-md bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-500" to={`/projects/${projectId}/editor/${f.id}`}>
                Open
              </Link>
            </li>
          ))}
          {files.length === 0 && <p className="text-sm text-slate-500">No files yet — create one below.</p>}
        </ul>

        <form className="mt-6 flex flex-col gap-3 border-t border-slate-800 pt-6 sm:flex-row sm:items-end" onSubmit={onCreateFile}>
          <div className="flex-1">
            <label className="text-xs font-medium text-slate-400">New file name</label>
            <input className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm" value={newFileName} onChange={(e) => setNewFileName(e.target.value)} />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-400">Template</label>
            <select
              className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
              value={templateType}
              onChange={(e) => setTemplateType(e.target.value)}
            >
              <option value="blank">Blank</option>
              <option value="social-post">Social post</option>
              <option value="poster">Poster</option>
              <option value="presentation-slide">Presentation slide</option>
            </select>
          </div>
          <button type="submit" className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500">
            Create file
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900/30 p-6">
        <h2 className="text-lg font-semibold text-white">Collaborators</h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-300">
          {members.map((m) => (
            <li key={m.userId}>
              {m.name ?? m.email} · {m.role}
            </li>
          ))}
        </ul>

        {role === "owner" && (
          <form className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={onInvite}>
            <div className="flex-1">
              <label className="text-xs font-medium text-slate-400">Invite by email</label>
              <input
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
                placeholder="colleague@university.edu"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
              />
            </div>
            <button type="submit" className="rounded-lg bg-slate-800 px-4 py-2 text-sm hover:bg-slate-700">
              Invite
            </button>
          </form>
        )}

        {pendingInvites.length > 0 && (
          <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/50 p-3">
            <p className="text-xs font-semibold uppercase text-slate-500">Pending invites</p>
            <ul className="mt-2 space-y-1 text-sm text-slate-300">
              {pendingInvites.map((i) => (
                <li key={i.id}>
                  {i.email} · {i.status}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
