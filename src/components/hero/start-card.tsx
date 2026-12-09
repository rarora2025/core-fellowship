"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { EmailStart } from "@/components/auth/email-start";
import { GoogleButton } from "@/components/auth/google-button";
import { Button } from "@/components/ui/button";
import { applyLinks } from "@/content/site";

const card =
  "w-full rounded-[22px] border border-border bg-card p-2 text-left";

/**
 * The start of the student application, sitting right in the hero:
 * "Continue with Google", or for now a typed Columbia or Barnard email.
 */
export function StartCard() {
  return (
    <div className={card}>
      <div className="px-3 pb-2 pt-4 text-center sm:px-4">
        <p className="text-[15px] font-medium">Start your application</p>
        <p className="mt-1 text-[13.5px] text-muted-foreground">Use your Columbia or Barnard account.</p>
        <GoogleButton className="mt-4" />
        <div className="flex items-center gap-3 text-[12.5px] text-subtle-foreground" aria-hidden="true">
          <span className="h-px flex-1 bg-border" />
          or use your email
          <span className="h-px flex-1 bg-border" />
        </div>
        <EmailStart className="mt-3" />
        <p className="pb-1 text-[12.5px] text-subtle-foreground">
          <Link href="/privacy" className="underline-offset-4 hover:text-foreground hover:underline">
            What we collect and who sees it
          </Link>
        </p>
      </div>
    </div>
  );
}

/** Signed in, but hasn't applied yet. */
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
    <div className="w-full rounded-[22px] border border-border bg-card p-2 text-left">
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
