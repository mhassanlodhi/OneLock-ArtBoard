import type { PresenceUser } from "../../store/editorStore";

type Props = {
  saveStatus: string;
  dirty: boolean;
  lockUserName: string | null;
  lockUserId: string | null;
  currentUserId: string | null;
  presence: PresenceUser[];
};

export function EditorStatusPanel({ saveStatus, dirty, lockUserName, lockUserId, currentUserId, presence }: Props) {
  const isEditor = lockUserId && currentUserId && lockUserId === currentUserId;
  return (
    <aside className="w-full shrink-0 border-t border-slate-800 bg-slate-950/90 p-4 text-sm text-slate-300 lg:w-72 lg:border-l lg:border-t-0">
      <div className="space-y-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Save</p>
          <p className="mt-1">
            {saveStatus === "saving" && "Saving…"}
            {saveStatus === "saved" && "All changes saved"}
            {saveStatus === "error" && "Save failed"}
            {saveStatus === "idle" && (dirty ? "Unsaved changes" : "Up to date")}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Lock</p>
          <p className="mt-1">
            {lockUserName ? (
              <>
                {isEditor ? "You are editing" : `Locked by ${lockUserName}`}
              </>
            ) : (
              "No one is editing (view mode)"
            )}
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Active users</p>
          <ul className="mt-2 space-y-1">
            {presence.length === 0 && <li className="text-slate-500">No other presence signals</li>}
            {presence.map((u) => (
              <li key={u.socketId} className="flex items-center justify-between gap-2">
                <span>{u.name}</span>
                {u.userId === lockUserId && <span className="text-xs text-amber-300">editing</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
