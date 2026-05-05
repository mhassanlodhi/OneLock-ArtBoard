import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { disconnectDrive, getDriveOAuthUrl, getDriveStatus } from "../../api/drive";
import { getApiErrorMessage } from "../../utils/apiError";

export function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [connected, setConnected] = useState<boolean | null>(null);
  const [banner, setBanner] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const s = await getDriveStatus();
        setConnected(s.connected);
      } catch {
        setConnected(false);
      }
    })();
  }, []);

  useEffect(() => {
    const drive = searchParams.get("drive");
    if (!drive) return;
    const reason = searchParams.get("reason");
    if (drive === "connected") {
      setBanner({ kind: "ok", text: "Google Drive connected. You can extend the API to upload or export files." });
      setConnected(true);
    } else if (drive === "error") {
      setBanner({
        kind: "err",
        text: reason ? decodeURIComponent(reason.replace(/\+/g, " ")) : "Google Drive connection failed.",
      });
    }
    const next = new URLSearchParams(searchParams);
    next.delete("drive");
    next.delete("reason");
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const onConnectDrive = async () => {
    setBusy(true);
    setBanner(null);
    try {
      const { url } = await getDriveOAuthUrl();
      window.location.href = url;
    } catch (e) {
      setBanner({ kind: "err", text: getApiErrorMessage(e, "Could not start Google Drive.") });
      setBusy(false);
    }
  };

  const onDisconnect = async () => {
    setBusy(true);
    setBanner(null);
    try {
      await disconnectDrive();
      setConnected(false);
      setBanner({ kind: "ok", text: "Disconnected Google Drive." });
    } catch (e) {
      setBanner({ kind: "err", text: getApiErrorMessage(e, "Could not disconnect.") });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-white">Settings</h1>
        <p className="mt-2 text-slate-400">Preferences and Google integrations.</p>
      </div>

      <section className="rounded-xl border border-slate-800 bg-slate-900/30 p-6">
        <h2 className="text-lg font-semibold text-white">Google Drive</h2>
        <p className="mt-2 text-sm text-slate-400">
          Connect your Google account so this app can store OAuth tokens for the Drive API (scope:{" "}
          <code className="text-xs text-sky-300">drive.file</code>). Uploading/downloading design files is left as a small follow-up using{" "}
          <code className="text-xs text-sky-300">googleapis</code> and the saved refresh token.
        </p>

        {banner?.kind === "ok" && (
          <p className="mt-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{banner.text}</p>
        )}
        {banner?.kind === "err" && (
          <p className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{banner.text}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          {connected === null ? (
            <span className="text-sm text-slate-500">Checking connection…</span>
          ) : connected ? (
            <>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200">
                Connected
              </span>
              <button
                type="button"
                disabled={busy}
                className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-200 hover:bg-slate-900 disabled:opacity-40"
                onClick={() => void onDisconnect()}
              >
                Disconnect Drive
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-40"
              onClick={() => void onConnectDrive()}
            >
              Connect Google Drive
            </button>
          )}
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Configure <code className="text-sky-400">GOOGLE_DRIVE_*</code> or reuse <code className="text-sky-400">GOOGLE_CLIENT_*</code> in{" "}
          <code className="text-sky-400">.env</code>. See README → Google Sign-In &amp; Drive.
        </p>
      </section>
    </div>
  );
}
