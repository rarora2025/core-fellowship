import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { InterviewView } from "@/components/board/interview-view";
import { fellowsReferredBy } from "@/lib/interview-notes";
import { loadApplicants, notesReady, onBoard } from "@/lib/server/board";

export const metadata: Metadata = { title: "Interview" };
export const dynamic = "force-dynamic";

/** One interview, full screen: who they are on one side, your notes on the other. */
export default async function InterviewPage({ params }: { params: Promise<{ id: string }> }) {
  // The layout shows the sign-in; this is a second check.
  if (!(await onBoard())) return null;
  const { id } = await params;
  const [applicants, ready] = await Promise.all([loadApplicants(), notesReady()]);
  const a = applicants.find((x) => x.id === id);
  if (!a) notFound();

  // The interview after this one, so you can go straight on.
  const next = a.booking
    ? applicants
        .filter((x) => x.booking && x.id !== a.id && x.booking.start > a.booking!.start)
        .sort((x, y) => x.booking!.start.localeCompare(y.booking!.start))[0]
    : undefined;
  const email = a.email.trim().toLowerCase();
  const referredBy = email
    ? applicants.filter((o) => o.id !== a.id && o.referrals.some((r) => r.email.trim().toLowerCase() === email)).map((o) => o.name || o.email)
    : [];

  const boosts = fellowsReferredBy(a, applicants, (o) => o.notes.decision);

  return <InterviewView a={a} notesReady={ready} referredBy={referredBy} boosts={boosts} next={next ? { id: next.id, name: next.name || next.email } : null} />;
}
