import { useState, type ReactNode } from "react";
import { CloseButton, Modal } from "../components/ui";
import {
  JOB_TYPES,
  ROUND_STATUSES,
  ROUND_TYPES,
  SOURCES,
  WORK_MODES,
  followUpStatus,
  formatDate,
  newId,
  stageLabel,
  today,
  withStage,
  type Application,
  type ResumeVersion,
  type Round,
} from "./model";
import { ExternalLink, Field, FollowUpChip, Select, StageSelect, inputClass } from "./ui";

function Shell({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  return (
    <Modal open onClose={onClose} label={title} className="w-[min(52rem,calc(100vw-1rem))]">
      <div className="flex max-h-[92dvh] flex-col">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
          <h2 className="font-display text-lg font-semibold">{title}</h2>
          <CloseButton onClick={onClose} />
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </Modal>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="mb-5">
      <legend className="mb-2 font-mono text-[0.7rem] font-medium uppercase tracking-[0.16em] text-sky">{title}</legend>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

const blankRound = (): Round => ({
  id: newId(),
  name: "",
  type: "Technical",
  scheduledAt: "",
  interviewer: "",
  meetingLink: "",
  status: "Scheduled",
  prepNotes: "",
  questions: "",
});

export function ApplicationForm({
  initial,
  isNew,
  resumes,
  onSave,
  onClose,
}: {
  initial: Application;
  isNew: boolean;
  resumes: ResumeVersion[];
  onSave: (app: Application) => void;
  onClose: () => void;
}) {
  const [app, setApp] = useState(initial);
  const set = <K extends keyof Application>(key: K, value: Application[K]) => setApp((a) => ({ ...a, [key]: value }));
  const text = (key: keyof Application, placeholder = "", type = "text") => (
    <input type={type} className={inputClass} placeholder={placeholder} value={app[key] as string} onChange={(e) => set(key, e.target.value as never)} />
  );
  const setRound = (id: string, next: Partial<Round>) => set("rounds", app.rounds.map((r) => (r.id === id ? { ...r, ...next } : r)));

  const submit = () => {
    if (!app.company.trim()) return;
    // A stage changed in the form is recorded in the history like any other move.
    const moved = app.stage !== initial.stage && !isNew ? withStage({ ...app, stage: initial.stage }, app.stage) : app;
    onSave({ ...moved, updatedAt: today() });
  };

  return (
    <Shell
      title={isNew ? "Add application" : `Edit ${initial.company}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary btn-sm" disabled={!app.company.trim()} onClick={submit}>
            {isNew ? "Add application" : "Save changes"}
          </button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <p className="mb-4 text-xs text-muted">Only the company name is required. Fill the rest in as you learn it.</p>
        <Group title="Company">
          <Field label="Company name *">{text("company", "e.g. Duckie")}</Field>
          <Field label="Company website">{text("website", "https://")}</Field>
          <Field label="Product / focus" wide>
            {text("focus", "What the company builds")}
          </Field>
        </Group>

        <Group title="Role">
          <Field label="Job title">{text("jobTitle", "e.g. AI Engineer Intern")}</Field>
          <Field label="Job type">
            <Select value={app.jobType} options={JOB_TYPES} placeholder="Not set" onChange={(v) => set("jobType", v)} />
          </Field>
          <Field label="Country">{text("country", "e.g. United States")}</Field>
          <Field label="City">{text("city", "e.g. San Francisco")}</Field>
          <Field label="Work mode">
            <Select value={app.workMode} options={WORK_MODES} placeholder="Not set" onChange={(v) => set("workMode", v)} />
          </Field>
          <Field label="Stipend / salary">{text("stipend", "e.g. $2,000/month or ₹40k/month")}</Field>
          <Field label="Job posting URL" wide>
            {text("postingUrl", "https://")}
          </Field>
        </Group>

        <Group title="Application">
          <Field label="Application date">{text("appliedDate", "", "date")}</Field>
          <Field label="Source">
            <Select value={app.source} options={SOURCES} placeholder="Not set" onChange={(v) => set("source", v)} />
          </Field>
          <Field label="Resume used">
            <select className={inputClass} value={app.resumeId} onChange={(e) => set("resumeId", e.target.value)}>
              <option value="">Not set</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {r.version}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Application email (yours)">{text("applicationEmail", "you@example.com", "email")}</Field>
          <Field label="Cover letter / document">{text("coverLetter", "Link or short description")}</Field>
          <Field label="What you pitched">{text("pitch", "Relevant skills or projects you highlighted")}</Field>
        </Group>

        <Group title="Contact">
          <Field label="Contact person">{text("contactPerson", "Recruiter or founder")}</Field>
          <Field label="Contact email">{text("contactEmail", "", "email")}</Field>
        </Group>

        <Group title="Status & follow-up">
          <Field label="Current status">
            <StageSelect value={app.stage} onChange={(s) => set("stage", s)} className="!py-2 !text-sm" />
          </Field>
          <Field label="Next interview round">{text("nextRound", "e.g. Technical Round 2")}</Field>
          <Field label="Next round date">{text("nextRoundDate", "", "date")}</Field>
          <Field label="Next follow-up">{text("followUpDate", "", "date")}</Field>
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input type="checkbox" className="h-4 w-4 accent-violet-600" checked={app.followUpDone} onChange={(e) => set("followUpDone", e.target.checked)} />
            Follow-up done
          </label>
          <Field label="Notes" wide>
            <textarea className={`${inputClass} resize-y`} rows={3} value={app.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
        </Group>

        <fieldset>
          <legend className="mb-2 font-mono text-[0.7rem] font-medium uppercase tracking-[0.16em] text-sky">Interview rounds</legend>
          <div className="grid gap-3">
            {app.rounds.map((r, i) => (
              <div key={r.id} className="rounded-xl border border-line p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold">Round {i + 1}</span>
                  <button type="button" className="text-xs text-red-500 hover:underline" onClick={() => set("rounds", app.rounds.filter((x) => x.id !== r.id))}>
                    Remove
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Round name">
                    <input className={inputClass} placeholder="e.g. Technical Round 1" value={r.name} onChange={(e) => setRound(r.id, { name: e.target.value })} />
                  </Field>
                  <Field label="Round type">
                    <Select value={r.type} options={ROUND_TYPES} placeholder="Type" onChange={(v) => setRound(r.id, { type: v || "Other" })} />
                  </Field>
                  <Field label="Date and time">
                    <input type="datetime-local" className={inputClass} value={r.scheduledAt} onChange={(e) => setRound(r.id, { scheduledAt: e.target.value })} />
                  </Field>
                  <Field label="Status">
                    <Select value={r.status} options={ROUND_STATUSES} placeholder="Status" onChange={(v) => setRound(r.id, { status: v || "Scheduled" })} />
                  </Field>
                  <Field label="Interviewer">
                    <input className={inputClass} value={r.interviewer} onChange={(e) => setRound(r.id, { interviewer: e.target.value })} />
                  </Field>
                  <Field label="Meeting link">
                    <input className={inputClass} placeholder="https://" value={r.meetingLink} onChange={(e) => setRound(r.id, { meetingLink: e.target.value })} />
                  </Field>
                  <Field label="Preparation notes" wide>
                    <textarea className={`${inputClass} resize-y`} rows={2} value={r.prepNotes} onChange={(e) => setRound(r.id, { prepNotes: e.target.value })} />
                  </Field>
                  <Field label="Questions asked" wide>
                    <textarea className={`${inputClass} resize-y`} rows={2} value={r.questions} onChange={(e) => setRound(r.id, { questions: e.target.value })} />
                  </Field>
                </div>
              </div>
            ))}
            <button type="button" className="btn btn-ghost btn-sm justify-self-start" onClick={() => set("rounds", [...app.rounds, blankRound()])}>
              + Add round
            </button>
          </div>
        </fieldset>
      </form>
    </Shell>
  );
}

function Info({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-sm">{children || <span className="text-muted">–</span>}</dd>
    </div>
  );
}

export function ApplicationDetail({
  app,
  resumes,
  onEdit,
  onDuplicate,
  onDelete,
  onUpdate,
  onClose,
}: {
  app: Application;
  resumes: ResumeVersion[];
  onEdit: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onUpdate: (app: Application) => void;
  onClose: () => void;
}) {
  const resume = resumes.find((r) => r.id === app.resumeId);
  const follow = followUpStatus(app);
  const location = [app.city, app.country].filter(Boolean).join(", ");

  return (
    <Shell
      title={app.company}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-ghost btn-sm mr-auto !text-red-500" onClick={onDelete}>
            Delete
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onDuplicate}>
            Duplicate
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={onEdit}>
            Edit
          </button>
        </>
      }
    >
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <StageSelect value={app.stage} onChange={(s) => onUpdate(withStage(app, s))} className="!py-1.5 !text-sm" />
        <FollowUpChip status={follow} date={app.followUpDate} />
        {follow && follow !== "Completed" && (
          <button type="button" className="text-xs text-sky hover:underline" onClick={() => onUpdate({ ...app, followUpDone: true, updatedAt: today() })}>
            Mark follow-up done
          </button>
        )}
        <span className="ml-auto flex gap-3 text-sm">
          <ExternalLink href={app.website}>Website</ExternalLink>
          <ExternalLink href={app.postingUrl}>Job posting</ExternalLink>
        </span>
      </div>

      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
        <Info label="Job title">{app.jobTitle}</Info>
        <Info label="Job type">{app.jobType}</Info>
        <Info label="Location">{[location, app.workMode].filter(Boolean).join(" · ")}</Info>
        <Info label="Stipend / salary">{app.stipend}</Info>
        <Info label="Applied">{formatDate(app.appliedDate)}</Info>
        <Info label="Source">{app.source}</Info>
        <Info label="Resume used">{resume ? `${resume.name} · ${resume.version}` : app.resumeId ? "(deleted resume)" : ""}</Info>
        <Info label="Contact">{[app.contactPerson, app.contactEmail].filter(Boolean).join(" · ")}</Info>
        <Info label="Applied with">{app.applicationEmail}</Info>
        <Info label="Next round">{[app.nextRound, formatDate(app.nextRoundDate)].filter(Boolean).join(" · ")}</Info>
        <Info label="Next follow-up">{formatDate(app.followUpDate)}</Info>
        <Info label="Last updated">{formatDate(app.updatedAt)}</Info>
      </dl>

      <dl className="mt-4 grid gap-3">
        <Info label="Product / focus">{app.focus}</Info>
        <Info label="What you pitched">{app.pitch}</Info>
        <Info label="Cover letter">{app.coverLetter}</Info>
        <Info label="Notes">
          <span className="whitespace-pre-wrap">{app.notes}</span>
        </Info>
      </dl>

      <h3 className="mt-6 font-display text-sm font-semibold">Stage history</h3>
      <ol className="mt-2 border-l border-line pl-4">
        {app.history.map((h, i) => (
          <li key={i} className="relative pb-2 text-sm">
            <span className="absolute -left-[1.3rem] top-1.5 h-2 w-2 rounded-full bg-violet" />
            <span className="mr-2 tabular-nums text-muted">{formatDate(h.date)}</span>
            {stageLabel(h.stage)}
          </li>
        ))}
      </ol>

      <h3 className="mt-4 font-display text-sm font-semibold">Interview rounds</h3>
      {app.rounds.length === 0 ? (
        <p className="mt-1 text-sm text-muted">No rounds yet. Add them with Edit.</p>
      ) : (
        <div className="mt-2 grid gap-2">
          {app.rounds.map((r) => (
            <div key={r.id} className="rounded-xl border border-line p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <b>{r.name || r.type}</b>
                <span className="chip">{r.type}</span>
                <span className="chip">{r.status}</span>
                {r.scheduledAt && <span className="text-muted">{new Date(r.scheduledAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</span>}
                <span className="ml-auto">
                  <ExternalLink href={r.meetingLink}>Join</ExternalLink>
                </span>
              </div>
              {r.interviewer && <p className="mt-1 text-muted">Interviewer: {r.interviewer}</p>}
              {r.prepNotes && <p className="mt-1 whitespace-pre-wrap">Prep: {r.prepNotes}</p>}
              {r.questions && <p className="mt-1 whitespace-pre-wrap">Questions: {r.questions}</p>}
            </div>
          ))}
        </div>
      )}
    </Shell>
  );
}
