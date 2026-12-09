"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/**
 * Start an application with a typed Columbia or Barnard email, no Google.
 * For now: the address isn't proved, so it only starts a new application
 * (see /api/auth/email).
 */
export function EmailStart({ className }: { className?: string }) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/auth/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    const body = (await res?.json().catch(() => null)) as { ok?: boolean; error?: string; next?: string } | null;
    if (!res?.ok || !body?.ok) {
      setBusy(false);
      return setError(body?.error ?? "That didn't work. Try again.");
    }
    router.push(body.next ?? "/apply/student");
    router.refresh();
  }

  return (
    <form onSubmit={start} className={cn("grid gap-1.5", className)} noValidate>
      <div className="flex gap-2">
        <label htmlFor="start-email" className="sr-only">
          Your Columbia or Barnard email
        </label>
        <Input
          id="start-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="uni@columbia.edu"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            setError(null);
          }}
          aria-invalid={!!error}
          aria-describedby="start-email-said"
          className="h-11"
        />
        <Button type="submit" variant="cta" disabled={busy || !email.trim()} className="h-11 shrink-0 rounded-xl px-4">
          {busy ? "Starting…" : "Continue"}
          {!busy && <ArrowRight className="transition-transform duration-300 group-hover/button:translate-x-0.5" />}
        </Button>
      </div>
      <p id="start-email-said" role="alert" className="min-h-5 text-center text-[13px] text-destructive">
        {error}
      </p>
    </form>
  );
}
