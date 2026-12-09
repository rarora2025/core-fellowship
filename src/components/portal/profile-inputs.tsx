"use client";

import * as React from "react";

import { ChipGroup } from "@/components/apply/chip-group";
import { EnvironmentPicker } from "@/components/portal/environment-picker";
import { InterestDigger, type InterestFooter } from "@/components/profile/interest-digger";
import { SizeSlider } from "@/components/profile/size-slider";
import { SkillPicker } from "@/components/profile/skill-picker";
import { SkillsGrid } from "@/components/profile/skills-grid";
import { locationOptions, workAuthOptions } from "@/content/profile";
import type { ProfileField, StudentProfile } from "@/lib/profile";

const INPUT_ID = "answer";

/** Wider card for the questions that need room. */
export function profileFieldIsWide(field: ProfileField) {
  return field === "place" || field === "skills" || field === "interest";
}

/** True when the question can be left empty, so its button says "Skip". (None can, now.) */
export function profileFieldSkippable(field: ProfileField, p: StudentProfile) {
  void field;
  void p;
  return false;
}

/** True when the question draws its own buttons (given a `footer`), so the form leaves its button and error line out. */
export function profileFieldHasFooter(field: ProfileField) {
  return field === "interest";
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
  footer,
}: {
  field: ProfileField;
  data: StudentProfile;
  set: <K extends keyof StudentProfile>(key: K, value: StudentProfile[K]) => void;
  onError: (msg: string) => void;
  describedBy?: string;
  invalid?: boolean;
  /** The form's button and error line, for a question that draws them itself (`profileFieldHasFooter`). */
  footer?: InterestFooter;
}) {
  const chips = { id: INPUT_ID, labelledBy: "question", describedBy, invalid };
  switch (field) {
    case "location":
      return <ChipGroup {...chips} options={locationOptions} value={data.location} onChange={(v) => set("location", v)} />;
    case "workAuth":
      return <ChipGroup {...chips} single options={workAuthOptions} value={data.workAuth} onChange={(v) => set("workAuth", v)} />;
    case "companySize":
      return (
        <SizeSlider
          value={data.companySize}
          people={data.companyPeople}
          onChange={(size, people) => {
            set("companySize", size);
            set("companyPeople", people);
          }}
          describedBy={describedBy}
          invalid={invalid}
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
    case "interest":
      return (
        <InterestDigger
          value={data.interest}
          level={data.interestLevel}
          title={data.interestTitle}
          onChange={(v) => set("interest", v)}
          onLevel={(l) => set("interestLevel", l)}
          onTitle={(t) => set("interestTitle", t)}
          describedBy={describedBy}
          invalid={invalid}
          footer={footer}
        />
      );
    case "environment":
      return <EnvironmentPicker value={data.environment} onChange={(v) => set("environment", v)} describedBy={describedBy} />;
  }
}
