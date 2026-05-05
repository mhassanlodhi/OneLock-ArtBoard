import { useEffect } from "react";
import { googleAuth } from "../../api/auth";
import type { AuthUser } from "../../types/user";
import { getApiErrorMessage } from "../../utils/apiError";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (cfg: { client_id: string; callback: (resp: { credential: string }) => void }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

type Props = {
  containerId: string;
  onSuccess: (token: string, user: AuthUser) => void;
  onError: (message: string) => void;
  setBusy?: (busy: boolean) => void;
};

export function GoogleSignInSection({ containerId, onSuccess, onError, setBusy }: Props) {
  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    const init = () => {
      if (cancelled) return;
      const el = document.getElementById(containerId);
      if (!el || !window.google?.accounts?.id) {
        window.setTimeout(init, 120);
        return;
      }
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (resp) => {
          try {
            setBusy?.(true);
            const { token, user } = await googleAuth(resp.credential);
            onSuccess(token, user);
          } catch (e) {
            onError(getApiErrorMessage(e, "Google sign-in failed."));
          } finally {
            setBusy?.(false);
          }
        },
      });
      el.innerHTML = "";
      window.google.accounts.id.renderButton(el, { theme: "outline", size: "large", width: 280 });
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [containerId, onSuccess, onError, setBusy]);

  if (!clientId) {
    return (
      <p className="mt-2 text-center text-xs text-slate-500">
        Google Sign-In disabled — add <code className="text-sky-400">VITE_GOOGLE_CLIENT_ID</code> matching the server{" "}
        <code className="text-sky-400">GOOGLE_CLIENT_ID</code>
      </p>
    );
  }

  return null;
}
