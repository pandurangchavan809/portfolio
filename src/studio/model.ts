import { contact, education, job, projectInfo, type Draft } from "./data";

export type Resume = {
  name: string;
  headline?: string;
  contact: { text: string; url?: string }[];
  summary: string;
  education: typeof education;
  skills: { label: string; items: string }[];
  job: typeof job;
  experience: string[];
  projects: { name: string; stack: string; url: string; linkLabel: string; bullets: string[] }[];
  certifications: string[];
  achievements: string[];
  compact: boolean;
};

export const toLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.replace(/^\s*[-•*]\s+/, "").trim())
    .filter(Boolean);

export function buildResume(draft: Draft): Resume {
  return {
    name: contact.name,
    headline: draft.showHeadline && draft.headline.trim() ? draft.headline.trim() : undefined,
    contact: [
      // With the phone shown, the shorter location keeps the contact line on one line.
      { text: draft.showPhone ? "Pune, India" : contact.location },
      { text: contact.email, url: `mailto:${contact.email}` },
      ...(draft.showPhone ? [{ text: contact.phone, url: `tel:${contact.phone.replace(/\s/g, "")}` }] : []),
      ...contact.links.map((link) => ({ text: link.label, url: link.url })),
    ],
    summary: draft.summary.trim(),
    education,
    skills: toLines(draft.skills).map((line) => {
      const at = line.indexOf(":");
      return at === -1 ? { label: "", items: line } : { label: line.slice(0, at).trim(), items: line.slice(at + 1).trim() };
    }),
    job,
    experience: toLines(draft.experience),
    projects: draft.projects
      .filter((p) => p.include)
      .filter((p) => projectInfo[p.id])
      .map((p) => ({ name: projectInfo[p.id].name, url: projectInfo[p.id].url, stack: p.stack.trim(), linkLabel: p.linkLabel.trim(), bullets: toLines(p.bullets) })),
    // Master resume layout: one certificate, one certificate, then two joined with "&".
    certifications: [draft.certSlots[0], draft.certSlots[1], [draft.certSlots[2], draft.certSlots[3]].filter(Boolean).join("  &  ")].filter(Boolean),
    achievements: toLines(draft.achievements),
    compact: draft.compact,
  };
}

/** All visible text, for keyword matching. */
export function resumeText(r: Resume) {
  return [
    r.headline,
    r.summary,
    ...r.skills.map((s) => `${s.label} ${s.items}`),
    ...r.experience,
    ...r.projects.flatMap((p) => [p.name, p.stack, ...p.bullets]),
    ...r.certifications,
  ].join("\n");
}
