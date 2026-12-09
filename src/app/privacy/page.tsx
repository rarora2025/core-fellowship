import type { Metadata } from "next";
import Link from "next/link";

import { PortalHeader } from "@/components/portal/portal-header";
import { team } from "@/content/interviews";
import { siteConfig } from "@/content/site";

export const metadata: Metadata = { title: "Privacy", description: `What ${siteConfig.name} collects and who sees it.` };

const h2 = "mt-9 text-[17px] font-semibold tracking-[-0.01em]";
const p = "mt-2 text-[15px] leading-relaxed text-muted-foreground";
const li = "text-[15px] leading-relaxed text-muted-foreground";

/**
 * What the site collects and who sees it, in plain words. Keep it true to
 * what the code does: change this page when that changes.
 */
export default function PrivacyPage() {
  return (
    <>
      <PortalHeader />
      <main id="main" className="mx-auto w-full max-w-[680px] px-5 pb-24 pt-12 sm:px-8">
        <h1 className="font-display text-[clamp(1.9rem,1.5rem+1.6vw,2.6rem)] font-bold tracking-[-0.02em]">Privacy</h1>
        <p className={p}>
          {siteConfig.name} is run by students in the {siteConfig.org}. This page says what the site collects, why, and who sees it.
        </p>

        <h2 className={h2}>What we collect</h2>
        <ul className="mt-2 grid list-disc gap-1.5 pl-5">
          <li className={li}>Your name and your Columbia or Barnard email: from Google when you sign in with it (we never see your Google password), or as you type them.</li>
          <li className={li}>
            What you put in your application: your graduation year, what you study, your LinkedIn, your resume, any links, your skills and where you
            place yourself, your top 1% interest, how you like to work, and the people you refer.
          </li>
          <li className={li}>The time of your conversation with us, if you book one.</li>
          <li className={li}>Notes our interviewers write about that conversation.</li>
        </ul>

        <h2 className={h2}>What it&apos;s for</h2>
        <p className={p}>
          Running the fellowship: reading applications, setting up conversations, and introducing students to startups. We don&apos;t sell it and we
          don&apos;t use it for advertising.
        </p>

        <h2 className={h2}>Who sees it</h2>
        <ul className="mt-2 grid list-disc gap-1.5 pl-5">
          <li className={li}>The {siteConfig.name} team.</li>
          <li className={li}>Startups we introduce you to may be sent your application and resume.</li>
          <li className={li}>Other applicants never see anything about you.</li>
        </ul>

        <h2 className={h2}>Services we use</h2>
        <ul className="mt-2 grid list-disc gap-1.5 pl-5">
          <li className={li}>Google, to sign you in.</li>
          <li className={li}>Supabase, where applications and resumes are stored, and Vercel, which hosts the site.</li>
          <li className={li}>
            Anthropic&apos;s Claude, an AI. The words of your top 1% interest are sent to it so it can ask you a follow-up, without your name or email.
            Your name, school, class year and major are sent to it to look up your LinkedIn profile, without your email. Interviewers&apos; notes are
            sent to it to help summarise the conversation.
          </li>
        </ul>

        <h2 className={h2}>Your choices</h2>
        <p className={p}>
          You can see and change your profile in <Link href="/portal" className="text-foreground underline underline-offset-4">your portal</Link>. To
          have your application deleted, or to ask anything about this page, email{" "}
          <a href={`mailto:${team[0].email}`} className="text-foreground underline underline-offset-4">
            {team[0].email}
          </a>
          .
        </p>
      </main>
    </>
  );
}
