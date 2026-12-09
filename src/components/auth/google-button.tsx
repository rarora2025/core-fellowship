"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { googleClientId } from "@/content/site";
import { cn } from "@/lib/utils";

type GoogleId = {
  initialize: (o: { client_id: string; callback: (r: { credential?: string }) => void; ux_mode?: "popup"; auto_select?: boolean }) => void;
  renderButton: (el: HTMLElement, o: Record<string, string | number>) => void;
};
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

let script: Promise<void> | null = null;
function loadGoogle() {
  script ??= new Promise<void>((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const el = document.createElement("script");
    el.src = "https://accounts.google.com/gsi/client";
    el.async = true;
    el.onload = () => resolve();
    el.onerror = () => {
      script = null;
      reject(new Error("Google's sign-in didn't load"));
    };
    document.head.appendChild(el);
  });
  return script;
}

/**
 * Google's own "Continue with Google" button. The only way to sign in:
 * Google proves the email, the server checks it's a Columbia or Barnard
 * account, and sends them on (the board, their portal, or the application).
 * `boardOnly` is for the board's sign-in screen: an account that isn't on
 * the board is told so there, instead of being sent to the application.
 */
export function GoogleButton({ boardOnly = false, className }: { boardOnly?: boolean; className?: string }) {
  const router = useRouter();
  const slot = React.useRef<HTMLDivElement>(null);
  const [error, setError] = React.useState<string | null>(googleClientId ? null : "Google sign-in isn't set up yet.");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!googleClientId) return;
    let off = false;
    loadGoogle()
      .then(() => {
        const id = window.google?.accounts.id;
        if (off || !id || !slot.current) return;
        id.initialize({
          client_id: googleClientId,
          ux_mode: "popup",
          auto_select: false,
          callback: async ({ credential }) => {
            if (!credential) return setError("That sign-in didn't work. Try again.");
            setBusy(true);
            setError(null);
            const res = await fetch("/api/auth/google", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ credential }),
            }).catch(() => null);
            const body = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string; next?: string; board?: boolean } | null;
            if (!res?.ok || !body?.ok) {
              setBusy(false);
              return setError(body?.error ?? "That sign-in didn't work. Try again.");
            }
            if (boardOnly && !body.board) {
              setBusy(false);
              return setError("You're signed in, but this account isn't on the board.");
            }
            router.push(boardOnly ? "/board" : (body.next ?? "/"));
            router.refresh();
          },
        });
        const width = Math.min(360, Math.max(220, Math.floor(slot.current.getBoundingClientRect().width)));
        id.renderButton(slot.current, { type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "pill", logo_alignment: "center", width });
      })
      .catch(() => !off && setError("Google's sign-in didn't load. Check your connection and reload."));
    return () => {
      off = true;
    };
  }, [boardOnly, router]);

  return (
    <div className={cn("grid justify-items-center gap-1.5", className)}>
      {/* Google draws its button into this box. */}
      <div ref={slot} className={cn("flex min-h-11 w-full justify-center", busy && "pointer-events-none opacity-60")} />
      <p role="alert" className="min-h-5 text-center text-[13px] text-destructive">
        {busy ? <span className="text-muted-foreground">Signing you in…</span> : error}
      </p>
    </div>
  );
}
