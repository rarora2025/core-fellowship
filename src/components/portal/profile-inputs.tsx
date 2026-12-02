"use client";

import * as React from "react";

import { ChipGroup } from "@/components/apply/chip-group";
import { EnvironmentPicker } from "@/components/portal/environment-picker";
import { DiamondCard } from "@/components/profile/diamond-card";
import { InterestDigger } from "@/components/profile/interest-digger";
import { SkillPicker } from "@/components/profile/skill-picker";
import { SkillsGrid } from "@/components/profile/skills-grid";
import { companySizeOptions, locationOptions, workAuthOptions } from "@/content/profile";
import type { ProfileField, StudentProfile } from "@/lib/profile";

const INPUT_ID = "answer";

/** One option that stands alone: picking it clears the rest, picking another clears it. */
function standalone(only: string, set: (v: string[]) => void) {
  return (v: string[]) => set(v.at(-1) === only ? [only] : v.filter((x) => x !== only));
}

/** Wider card for the questions that need room. */
export function profileFieldIsWide(field: ProfileField) {
  return field === "place" || field === "skills" || field === "diamond" || field === "interest";
}

/** True when the question can be left empty, so its button says "Skip". (None can, now.) */
export function profileFieldSkippable(field: ProfileField, p: StudentProfile) {
  void field;
  void p;
  return false;
}

/**
 * The control for one profile question. Used by the application (where
 * the profile is asked inline) and by the portal's editor.
 */
export function ProfileInput({
  field,
  data,
  set,
  onError,
  describedBy,
  invalid,
}: {
  field: ProfileField;
  data: StudentProfile;
  set: <K extends keyof StudentProfile>(key: K, value: StudentProfile[K]) => void;
  onError: (msg: string) => void;
  describedBy?: string;
  invalid?: boolean;
}) {
  const chips = { id: INPUT_ID, labelledBy: "question", describedBy, invalid };
  switch (field) {
    case "location":
      return <ChipGroup {...chips} options={locationOptions} value={data.location} onChange={(v) => set("location", v)} />;
    case "workAuth":
      return <ChipGroup {...chips} single options={workAuthOptions} value={data.workAuth} onChange={(v) => set("workAuth", v)} />;
    case "companySize":
      return (
        <ChipGroup
          {...chips}
          options={companySizeOptions}
          value={data.companySize}
          onChange={standalone("No preference", (v) => set("companySize", v))}
        />
      );
    case "place":
      return <SkillsGrid value={data.place} onChange={(p) => set("place", p)} describedBy={describedBy} invalid={invalid} />;
    case "skills":
      return (
        <SkillPicker
          place={data.place}
          value={data.skills}
          onChange={(v) => set("skills", v)}
          onError={onError}
          describedBy={describedBy}
          invalid={invalid}
        />
      );
    case "diamond":
      return data.diamond ? (
        <DiamondCard diamond={data.diamond} reveal className="py-2" />
      ) : (
        <p className="py-6 text-center text-[14px] text-muted-foreground">Place yourself on the grid first, and your archetype shows up here.</p>
      );
    case "interest":
      return <InterestDigger value={data.interest} onChange={(v) => set("interest", v)} describedBy={describedBy} invalid={invalid} />;
    case "environment":
      return <EnvironmentPicker value={data.environment} onChange={(v) => set("environment", v)} describedBy={describedBy} />;
  }
}
