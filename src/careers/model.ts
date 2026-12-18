/** Data model and derived metrics for the job application tracker. Dates are local "YYYY-MM-DD". */

export const STAGES = [
  { id: "interested", label: "Interested", rank: 0 },
  { id: "preparing", label: "Preparing", rank: 1 },
  { id: "applied", label: "Applied", rank: 2 },
  { id: "email_sent", label: "Email Sent", rank: 2 },
  { id: "response", label: "Response Received", rank: 3 },
  { id: "assessment", label: "Assessment", rank: 4 },
  { id: "hr", label: "HR Interview", rank: 5 },
  { id: "tech1", label: "Technical Round 1", rank: 6 },
  { id: "tech2", label: "Technical Round 2", rank: 7 },
  { id: "final", label: "Final Interview", rank: 8 },
  { id: "offer", label: "Offer Received", rank: 9 },
  { id: "accepted", label: "Accepted", rank: 10 },
  // Closed stages carry no rank: progress is read from the history before them.
  { id: "rejected", label: "Rejected", rank: -1 },
  { id: "withdrawn", label: "Withdrawn", rank: -1 },
  { id: "no_response", label: "No Response", rank: -1 },
] as const;

export type StageId = (typeof STAGES)[number]["id"];
export const stageLabel = (id: StageId) => STAGES.find((s) => s.id === id)?.label ?? id;
const rankOf = (id: StageId) => STAGES.find((s) => s.id === id)?.rank ?? -1;

export const JOB_TYPES = ["Internship", "Full-time", "Contract", "Freelance"] as const;
export const WORK_MODES = ["Remote", "Hybrid", "Onsite"] as const;
export const SOURCES = ["LinkedIn", "Company Website", "Referral", "Email Outreach", "Job Board", "Other"] as const;
export const ROUND_TYPES = ["Assessment", "HR", "Technical", "Managerial", "Final", "Other"] as const;
export const ROUND_STATUSES = ["Scheduled", "Completed", "Passed", "Failed", "Cancelled"] as const;

export type Round = {
  id: string;
  name: string;
  type: (typeof ROUND_TYPES)[number];
  /** "YYYY-MM-DDTHH:mm" */
  scheduledAt: string;
  interviewer: string;
  meetingLink: string;
  status: (typeof ROUND_STATUSES)[number];
  prepNotes: string;
  questions: string;
};

export type Application = {
  id: string;
  company: string;
  website: string;
  focus: string;
  jobTitle: string;
  jobType: (typeof JOB_TYPES)[number] | "";
  country: string;
  city: string;
  workMode: (typeof WORK_MODES)[number] | "";
  stipend: string;
  appliedDate: string;
  source: (typeof SOURCES)[number] | "";
  contactPerson: string;
  contactEmail: string;
  applicationEmail: string;
  postingUrl: string;
  resumeId: string;
  coverLetter: string;
  /** What from your background you pitched for this company. */
  pitch: string;
  stage: StageId;
  nextRound: string;
  nextRoundDate: string;
  followUpDate: string;
  followUpDone: boolean;
  notes: string;
  rounds: Round[];
  history: { stage: StageId; date: string }[];
  createdAt: string;
  updatedAt: string;
};

export type ResumeVersion = {
  id: string;
  name: string;
  version: string;
  targetRole: string;
  skills: string;
  notes: string;
  uploadedAt: string;
  /** Name of the PDF stored in IndexedDB under this resume's id, if any. */
  fileName: string;
};

export const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const addDays = (date: string, days: number) => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const newId = () => crypto.randomUUID();

export function blankApplication(): Application {
  const now = today();
  return {
    id: newId(),
    company: "",
    website: "",
    focus: "",
    jobTitle: "",
    jobType: "",
    country: "",
    city: "",
    workMode: "",
    stipend: "",
    appliedDate: now,
    source: "",
    contactPerson: "",
    contactEmail: "",
    applicationEmail: "",
    postingUrl: "",
    resumeId: "",
    coverLetter: "",
    pitch: "",
    stage: "applied",
    nextRound: "",
    nextRoundDate: "",
    followUpDate: addDays(now, 7),
    followUpDone: false,
    notes: "",
    rounds: [],
    history: [{ stage: "applied", date: now }],
    createdAt: now,
    updatedAt: now,
  };
}

/** Moves an application to a stage and records it in the history. */
export function withStage(app: Application, stage: StageId, date = today()): Application {
  if (app.stage === stage) return app;
  return { ...app, stage, updatedAt: date, history: [...app.history, { stage, date }] };
}

export type FollowUp = "Completed" | "Overdue" | "Due today" | "Pending" | "";

export function followUpStatus(app: Application, on = today()): FollowUp {
  if (!app.followUpDate) return "";
  if (app.followUpDone) return "Completed";
  if (["rejected", "withdrawn", "accepted"].includes(app.stage)) return "";
  if (app.followUpDate < on) return "Overdue";
  if (app.followUpDate === on) return "Due today";
  return "Pending";
}

// ---------- Progress ----------

/** The furthest pipeline stage an application has reached, from its whole history. */
export function furthestRank(app: Application) {
  return Math.max(rankOf(app.stage), ...app.history.map((h) => rankOf(h.stage)));
}

const INTERVIEW_STAGES: StageId[] = ["assessment", "hr", "tech1", "tech2", "final"];

/** Whether the application was actually sent (not just a lead). */
export const isSubmitted = (a: Application) => furthestRank(a) >= 2 || ["rejected", "no_response"].includes(a.stage);
/** A real reply from the company: any progress past "sent", or a rejection. Silence is not a response. */
export const hasResponse = (a: Application) => furthestRank(a) >= 3 || a.stage === "rejected";
export const reachedAssessment = (a: Application) => furthestRank(a) >= 4;
/** Reached a real interview (HR or later), not just an assessment. */
export const reachedInterview = (a: Application) => furthestRank(a) >= 5;
export const reachedFinal = (a: Application) => furthestRank(a) >= 8;
export const reachedOffer = (a: Application) => furthestRank(a) >= 9;

export const isInterviewing = (a: Application) => INTERVIEW_STAGES.includes(a.stage);

export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

/** Rates over submitted applications (leads you have not sent yet are left out). */
export function rates(apps: Application[]) {
  const sent = apps.filter(isSubmitted);
  const n = sent.length;
  return {
    sent: n,
    responded: sent.filter(hasResponse).length,
    assessed: sent.filter(reachedAssessment).length,
    interviewed: sent.filter(reachedInterview).length,
    finals: sent.filter(reachedFinal).length,
    offers: sent.filter(reachedOffer).length,
    rejected: sent.filter((a) => a.stage === "rejected").length,
    /** Sent, no reply of any kind yet (includes ones marked No Response). Never counted as rejections. */
    silent: sent.filter((a) => !hasResponse(a) && a.stage !== "withdrawn").length,
    responseRate: pct(sent.filter(hasResponse).length, n),
    interviewRate: pct(sent.filter(reachedInterview).length, n),
    offerRate: pct(sent.filter(reachedOffer).length, n),
    rejectionRate: pct(sent.filter((a) => a.stage === "rejected").length, n),
  };
}

/** Status groups for the distribution chart, in fixed palette order. */
export const STATUS_GROUPS: { label: string; stages: StageId[] }[] = [
  { label: "Awaiting reply", stages: ["applied", "email_sent"] },
  { label: "Responded", stages: ["response"] },
  { label: "Interviewing", stages: INTERVIEW_STAGES },
  { label: "No response", stages: ["no_response"] },
  { label: "Rejected", stages: ["rejected"] },
  { label: "Offer", stages: ["offer", "accepted"] },
  { label: "Not sent / withdrawn", stages: ["interested", "preparing", "withdrawn"] },
];

export const monthKey = (date: string) => date.slice(0, 7);
export const monthLabel = (key: string) =>
  new Date(`${key}-01T00:00:00`).toLocaleDateString("en-GB", { month: "short", year: "2-digit" });

/** Monday of the week containing the date. */
export function weekKey(date: string) {
  const d = new Date(`${date}T00:00:00`);
  const offset = (d.getDay() + 6) % 7;
  return addDays(date, -offset);
}

export const formatDate = (date: string) =>
  date ? new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
