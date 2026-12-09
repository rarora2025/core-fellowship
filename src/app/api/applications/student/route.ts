import { NextResponse } from "next/server";

import {
  emptyStudentApplication,
  validateStudentApplication,
  type StudentApplication,
} from "@/lib/applications/student";
import { checkProfileField, profileFields, sanitizeProfile } from "@/lib/profile";
import { resumeExists, saveStudentApplication } from "@/lib/server/submissions";
import { saveProfile } from "@/lib/server/portal";
import { currentUser } from "@/lib/server/session";
import { store } from "@/lib/server/store";

export const runtime = "nodejs";

/**
 * Receives a student application as JSON, with the profile answers
 * inside it. The resume is uploaded first through /api/uploads/resume
 * and referenced here by id.
 */
export async function POST(request: Request) {
  // Applying needs a sign-in, and the application is for that email whatever the browser sends.
  const user = await currentUser();
  if (!user) return NextResponse.json({ ok: false, error: "Sign in first." }, { status: 401 });
  let parsed: Partial<StudentApplication>;
  try {
    parsed = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid application data." }, { status: 400 });
  }

  // The diamond is worked out here from place and skills, never taken from
  // the browser, and saved a second time as "the application diamond".
  const sanitized = sanitizeProfile(parsed.profile);
  const profile = { ...sanitized, firstDiamond: sanitized.diamond };
  const application: StudentApplication = { ...emptyStudentApplication, ...parsed, email: user.email, profile };
  const errors: Record<string, string> = { ...validateStudentApplication(application) };
  for (const f of profileFields) {
    const msg = checkProfileField(f, profile);
    if (msg) errors[f] = msg;
  }
  if (!application.resume?.id || !(await resumeExists(application.resume.id))) {
    errors.resume = "Upload your resume again.";
  }
  if (Object.keys(errors).length) {
    return NextResponse.json({ ok: false, errors }, { status: 422 });
  }

  // Already applied from this email? No second application: their portal has it.
  if (await store.applicationIdForEmail(application.email)) {
    return NextResponse.json({ ok: false, alreadyApplied: true, error: "You've already applied. Your portal has your application." }, { status: 409 });
  }

  // The profile lives in its own table, so the portal can edit it later.
  const { profile: _profile, ...rest } = application;
  void _profile;
  // Someone who only typed their email: the application remembers their browser's mark, so only it opens the portal.
  const id = await saveStudentApplication(user.verified ? rest : { ...rest, emailSession: user.sid });
  await saveProfile(id, profile);

  // They're already signed in, so their portal is open to them straight away.
  return NextResponse.json({ ok: true, id, next: "/portal/interview" }, { status: 201 });
}
