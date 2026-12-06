"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { applyLinks } from "@/content/site";

const card =
  "w-full rounded-[22px] border border-border bg-card p-2 text-left shadow-[0_1px_2px_rgb(var(--shadow-color)/0.05),0_24px_48px_-24px_rgb(var(--shadow-color)/0.25)]";

/**
 * The start of the student application, sitting right in the hero:
 * "Continue with Google". It's the only way in, so every applicant's email
 * is one Google has verified, and it has to be a Columbia or Barnard account.
 */
export function StartCard() {
  return (
    <div className={card}>
      <div className="px-3 pb-2 pt-4 text-center sm:px-4">
        <p className="text-[15px] font-medium">Start your application</p>
        <p className="mt-1 text-[13.5px] text-muted-foreground">Use your Columbia or Barnard Google account.</p>
        <GoogleButton className="mt-4" />
        <p className="pb-1 text-[12.5px] text-subtle-foreground">
          <Link href="/privacy" className="underline-offset-4 hover:text-foreground hover:underline">
            What we collect and who sees it
          </Link>
        </p>
      </div>
    </div>
  );
}

/** Signed in with Google, but hasn't applied yet. */
export function ContinueCard({ email }: { email: string }) {
  return (
    <div className={card}>
      <div className="px-3 pb-3 pt-4 sm:px-4">
        <p className="text-[17px] font-medium tracking-[-0.01em]">You&apos;re signed in.</p>
        <p className="mt-1 text-[14px] text-muted-foreground">
          Applying as <span className="text-foreground">{email}</span>. It takes about five minutes.
        </p>
        <Button asChild size="lg" variant="cta" className="mt-4 h-12 w-full rounded-xl">
          <Link href={applyLinks.student.href}>
            Start your application
            <ArrowRight className="transition-transform duration-300 group-hover/button:translate-x-0.5" />
          </Link>
        </Button>
        <form action="/portal/leave" method="post" className="mt-2 text-center">
          <button type="submit" className="text-[13px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            Not you? Sign out
          </button>
        </form>
      </div>
    </div>
  );
}

/** In place of the start card for someone who has already applied. */
export function WelcomeBack({ first }: { first: string }) {
  return (
    <div className="w-full rounded-[22px] border border-border bg-card p-2 text-left shadow-[0_1px_2px_rgb(var(--shadow-color)/0.05),0_24px_48px_-24px_rgb(var(--shadow-color)/0.25)]">
      <div className="px-3 pb-3 pt-4 sm:px-4">
        <p className="text-[17px] font-medium tracking-[-0.01em]">Welcome back{first ? `, ${first}` : ""}.</p>
        <p className="mt-1 text-[14px] text-muted-foreground">You&apos;ve applied. Your profile and your conversation are in your portal.</p>
        <Button asChild size="lg" variant="cta" className="mt-4 h-12 w-full rounded-xl">
          <Link href="/portal">
            Go to my portal
            <ArrowRight className="transition-transform duration-300 group-hover/button:translate-x-0.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
