import { useState } from "react";
import { CloseButton, Modal } from "../components/ui";
import { getFile } from "./db";
import { hasResponse, isSubmitted, newId, pct, reachedInterview, reachedOffer, today, type Application, type ResumeVersion } from "./model";
import { Field, inputClass } from "./ui";

const blankResume = (): ResumeVersion => ({ id: newId(), name: "", version: "v1", targetRole: "", skills: "", notes: "", uploadedAt: today(), fileName: "" });

/** Opens or downloads a stored PDF through a temporary blob: URL that only exists on this device. */
async function openFile(resume: ResumeVersion, download: boolean) {
  const file = await getFile(resume.id);
  if (!file) return;
  const url = URL.createObjectURL(file);
  if (download) {
    Object.assign(document.createElement("a"), { href: url, download: resume.fileName || `${resume.name}.pdf` }).click();
  } else {
    window.open(url, "_blank", "noopener");
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export function Resumes({
  resumes,
  apps,
  onSave,
  onDelete,
}: {
  resumes: ResumeVersion[];
  apps: Application[];
  onSave: (resume: ResumeVersion, file?: File) => Promise<void>;
  onDelete: (resume: ResumeVersion) => void;
}) {
  const [editing, setEditing] = useState<{ resume: ResumeVersion; isNew: boolean } | null>(null);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">PDFs are stored only in this browser and never get a public URL. Back up to move them to another device.</p>
        <div className="flex gap-2">
          <a href="#/studio" className="btn btn-ghost btn-sm">
            Open Resume Studio
          </a>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing({ resume: blankResume(), isNew: true })}>
            + Add resume
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {resumes.map((r) => {
          const used = apps.filter((a) => a.resumeId === r.id && isSubmitted(a));
          const interviews = used.filter(reachedInterview).length;
          return (
            <article key={r.id} className="card flex flex-col p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-semibold">{r.name}</h3>
                  <p className="text-xs text-muted">
                    {r.version} · added {r.uploadedAt}
                  </p>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing({ resume: r, isNew: false })}>
                  Edit
                </button>
              </div>
              {r.targetRole && <p className="mt-3 text-sm">Target: {r.targetRole}</p>}
              {r.skills && <p className="mt-1 text-xs text-muted">Emphasizes: {r.skills}</p>}
              {r.notes && <p className="mt-1 text-xs text-muted">{r.notes}</p>}

              <dl className="mt-4 grid grid-cols-4 gap-2 border-t border-line pt-3 text-center tabular-nums">
                {[
                  ["Applied", used.length],
                  ["Replies", used.filter(hasResponse).length],
                  ["Interviews", interviews],
                  ["Offers", used.filter(reachedOffer).length],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dd className="font-display text-lg font-semibold">{value}</dd>
                    <dt className="text-[0.68rem] text-muted">{label}</dt>
                  </div>
                ))}
              </dl>
              <p className="mt-2 text-center text-xs text-muted">Interview conversion {pct(interviews, used.length)}%</p>

              <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                {r.fileName ? (
                  <>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openFile(r, false)}>
                      View PDF
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openFile(r, true)}>
                      Download
                    </button>
                  </>
                ) : (
                  <span className="text-xs text-muted">No PDF uploaded yet</span>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {editing && (
        <ResumeForm
          initial={editing.resume}
          isNew={editing.isNew}
          onClose={() => setEditing(null)}
          onSave={async (resume, file) => {
            await onSave(resume, file);
            setEditing(null);
          }}
          onDelete={() => {
            onDelete(editing.resume);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function ResumeForm({
  initial,
  isNew,
  onSave,
  onDelete,
  onClose,
}: {
  initial: ResumeVersion;
  isNew: boolean;
  onSave: (r: ResumeVersion, file?: File) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [resume, setResume] = useState(initial);
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");
  const set = (key: keyof ResumeVersion, value: string) => setResume((r) => ({ ...r, [key]: value }));

  return (
    <Modal open onClose={onClose} label="Resume" className="w-[min(36rem,calc(100vw-1rem))]">
      <form
        className="flex max-h-[92dvh] flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          if (resume.name.trim()) onSave(file ? { ...resume, fileName: file.name, uploadedAt: today() } : resume, file);
        }}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="font-display text-lg font-semibold">{isNew ? "Add resume" : `Edit ${initial.name}`}</h2>
          <CloseButton onClick={onClose} />
        </div>
        <div className="grid gap-3 overflow-y-auto px-5 py-4 sm:grid-cols-2">
          <Field label="Resume name *">
            <input className={inputClass} placeholder="e.g. GenAI / LLM Engineer Resume" value={resume.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
          <Field label="Version">
            <input className={inputClass} value={resume.version} onChange={(e) => set("version", e.target.value)} />
          </Field>
          <Field label="Target role" wide>
            <input className={inputClass} value={resume.targetRole} onChange={(e) => set("targetRole", e.target.value)} />
          </Field>
          <Field label="Skills emphasized" wide>
            <input className={inputClass} value={resume.skills} onChange={(e) => set("skills", e.target.value)} />
          </Field>
          <Field label="Notes" wide>
            <textarea className={`${inputClass} resize-y`} rows={2} value={resume.notes} onChange={(e) => set("notes", e.target.value)} />
          </Field>
          <Field label={resume.fileName ? `PDF (current: ${resume.fileName}). Choose a file to replace it.` : "PDF file"} wide>
            <input
              type="file"
              accept="application/pdf"
              className="text-sm text-ink file:mr-3 file:rounded-full file:border file:border-line file:bg-surface-solid file:px-3 file:py-1.5 file:text-ink"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setError(f && f.type !== "application/pdf" ? "Choose a PDF file." : "");
                setFile(f && f.type === "application/pdf" ? f : undefined);
              }}
            />
          </Field>
          {error && <p className="text-sm text-red-500 sm:col-span-2">{error}</p>}
        </div>
        <div className="flex gap-2 border-t border-line px-5 py-3">
          {!isNew && (
            <button
              type="button"
              className="btn btn-ghost btn-sm mr-auto !text-red-500"
              onClick={() => confirm(`Delete ${initial.name} and its PDF? Applications that used it keep their records.`) && onDelete()}
            >
              Delete
            </button>
          )}
          <button type="button" className="btn btn-ghost btn-sm ml-auto" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={!resume.name.trim()}>
            Save
          </button>
        </div>
      </form>
    </Modal>
  );
}
