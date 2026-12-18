/**
 * Local storage for the tracker: IndexedDB in this browser. Nothing is sent to a server, and resume
 * PDFs are never given a public URL; they open through temporary blob: links on this device only.
 * Use Backup / Restore to move data between browsers or devices.
 */
import type { Application, ResumeVersion } from "./model";

const DB_NAME = "career-crm";
const STORES = ["applications", "resumes", "files"] as const;
type Store = (typeof STORES)[number];

let dbPromise: Promise<IDBDatabase> | undefined;

function db() {
  dbPromise ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const d = request.result;
      d.createObjectStore("applications", { keyPath: "id" });
      d.createObjectStore("resumes", { keyPath: "id" });
      d.createObjectStore("files");
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function run<T>(store: Store, mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>) {
  const d = await db();
  return new Promise<T>((resolve, reject) => {
    const request = op(d.transaction(store, mode).objectStore(store));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const listApplications = () => run<Application[]>("applications", "readonly", (s) => s.getAll());
export const saveApplication = (app: Application) => run("applications", "readwrite", (s) => s.put(app));
export const deleteApplication = (id: string) => run("applications", "readwrite", (s) => s.delete(id));

export const listResumes = () => run<ResumeVersion[]>("resumes", "readonly", (s) => s.getAll());
export const saveResume = (resume: ResumeVersion) => run("resumes", "readwrite", (s) => s.put(resume));
export const deleteResume = async (id: string) => {
  await run("resumes", "readwrite", (s) => s.delete(id));
  await run("files", "readwrite", (s) => s.delete(id));
};

export const saveFile = (resumeId: string, file: Blob) => run("files", "readwrite", (s) => s.put(file, resumeId));
export const getFile = (resumeId: string) => run<Blob | undefined>("files", "readonly", (s) => s.get(resumeId));

// ---------- Backup ----------

type Backup = { app: "career-crm"; version: 1; exportedAt: string; applications: Application[]; resumes: ResumeVersion[]; files: Record<string, string> };

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

export async function exportBackup(): Promise<Blob> {
  const [applications, resumes] = await Promise.all([listApplications(), listResumes()]);
  const files: Record<string, string> = {};
  for (const r of resumes) {
    const file = await getFile(r.id);
    if (file) files[r.id] = await toDataUrl(file);
  }
  const backup: Backup = { app: "career-crm", version: 1, exportedAt: new Date().toISOString(), applications, resumes, files };
  return new Blob([JSON.stringify(backup)], { type: "application/json" });
}

/** Merges a backup into this browser's data; records with the same id are replaced. */
export async function importBackup(file: File) {
  const backup = JSON.parse(await file.text()) as Backup;
  if (backup.app !== "career-crm") throw new Error("This is not a tracker backup file.");
  for (const app of backup.applications ?? []) await saveApplication(app);
  for (const resume of backup.resumes ?? []) await saveResume(resume);
  for (const [id, dataUrl] of Object.entries(backup.files ?? {})) await saveFile(id, await (await fetch(dataUrl)).blob());
  return { applications: backup.applications?.length ?? 0, resumes: backup.resumes?.length ?? 0 };
}
