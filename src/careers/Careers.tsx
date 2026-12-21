import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../components/ui";
import { PrivateGate, PrivateNav } from "../private/Gate";
import { KEY_HASH } from "../private/lock";
import { navigate, useHash } from "../private/useHash";
import { Analytics } from "./Analytics";
import { ApplicationDetail, ApplicationForm } from "./ApplicationModals";
import * as store from "./db";
import {
  JOB_TYPES,
  SOURCES,
  STAGES,
  blankApplication,
  followUpStatus,
  formatDate,
  isInterviewing,
  isSubmitted,
  newId,
  pct,
  rates,
  stageLabel,
  today,
  addDays,
  withStage,
  type Application,
  type FollowUp,
  type ResumeVersion,
  type StageId,
} from "./model";
import { Resumes } from "./Resumes";
import { SEED_RESUMES, loadPrivateSeed } from "./seed";
import { Card, ExternalLink, FollowUpChip, Stat, StageBadge, StageSelect } from "./ui";

const TABS = ["Overview", "Applications", "Pipeline", "Analytics", "Resumes"] as const;
type Tab = (typeof TABS)[number];

/**
 * Routes (all under #/applications):
 *   #/applications              Overview          #/applications/new          Add application
 *   #/applications/list         Applications      #/applications/app/<id>     Application details
 *   #/applications/pipeline     Pipeline          #/applications/app/<id>/edit  Edit application
 *   #/applications/analytics    Analytics
 *   #/applications/resumes      Resume library
 */
const BASE = "#/applications";
const TAB_PATHS: Record<Tab, string> = { Overview: "", Applications: "list", Pipeline: "pipeline", Analytics: "analytics", Resumes: "resumes" };
const tabHref = (t: Tab) => (TAB_PATHS[t] ? `${BASE}/${TAB_PATHS[t]}` : BASE);

type Route = { kind: "tab"; tab: Tab } | { kind: "new" } | { kind: "app"; id: string; edit: boolean };

function parseRoute(hash: string): Route {
  const [first = "", id, action] = hash.slice(BASE.length).split("/").filter(Boolean).map(decodeURIComponent);
  if (first === "new") return { kind: "new" };
  if (first === "app" && id) return { kind: "app", id, edit: action === "edit" };
  const tab = (Object.keys(TAB_PATHS) as Tab[]).find((t) => TAB_PATHS[t] === first) ?? "Overview";
  return { kind: "tab", tab };
}
const SEEDED_KEY = "career-crm:seeded";

export default function Careers() {
  return <PrivateGate>{(onLock) => <Dashboard onLock={onLock} />}</PrivateGate>;
}

function Dashboard({ onLock }: { onLock?: () => void }) {
  const [apps, setApps] = useState<Application[]>([]);
  const [resumes, setResumes] = useState<ResumeVersion[]>([]);
  const [loaded, setLoaded] = useState(false);
  const route = parseRoute(useHash());
  // Details and forms open over the tab you came from.
  const [lastTab, setLastTab] = useState<Tab>(route.kind === "tab" ? route.tab : "Overview");
  const tab = route.kind === "tab" ? route.tab : lastTab;
  const [form, setForm] = useState<{ app: Application; isNew: boolean } | null>(null);
  const [message, setMessage] = useState("");
  const restoreRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (route.kind === "tab") setLastTab(route.tab);
  }, [route.kind === "tab" && route.tab]); // eslint-disable-line react-hooks/exhaustive-deps

  const backToTab = () => navigate(tabHref(tab));
  const openDetail = (id: string) => navigate(`${BASE}/app/${encodeURIComponent(id)}`);
  const openEdit = (id: string) => navigate(`${BASE}/app/${encodeURIComponent(id)}/edit`);

  // The URL decides which form is open. A duplicate keeps its prefilled copy on the "new" route.
  const routeKey = route.kind === "app" ? `app/${route.id}/${route.edit}` : route.kind === "new" ? "new" : "tab";
  useEffect(() => {
    if (!loaded) return;
    if (route.kind === "new") setForm((f) => (f?.isNew ? f : { app: blankApplication(), isNew: true }));
    else if (route.kind === "app" && route.edit) {
      const app = apps.find((a) => a.id === route.id);
      setForm(app ? { app, isNew: false } : null);
    } else setForm(null);
  }, [routeKey, loaded]); // eslint-disable-line react-hooks/exhaustive-deps

  const reload = async () => {
    const [a, r] = await Promise.all([store.listApplications(), store.listResumes()]);
    setApps(a);
    setResumes(r);
  };

  // First run on this browser: add the resume library, and (on your laptop) your application history.
  useEffect(() => {
    (async () => {
      if (!localStorage.getItem(SEEDED_KEY)) {
        if (!(await store.listResumes()).length) for (const r of SEED_RESUMES) await store.saveResume(r);
        if (!(await store.listApplications()).length) for (const a of await loadPrivateSeed()) await store.saveApplication(a);
        localStorage.setItem(SEEDED_KEY, today());
      }
      await reload();
      setLoaded(true);
    })().catch((e) => setMessage(`Could not open local storage: ${e}`));
  }, []);

  const loadHistory = async () => {
    const seed = await loadPrivateSeed();
    for (const a of seed) await store.saveApplication(a);
    if (!(await store.listResumes()).length) for (const r of SEED_RESUMES) await store.saveResume(r);
    await reload();
    flash(`Loaded ${seed.length} applications from your laptop's private file.`);
  };

  const flash = (text: string) => {
    setMessage(text);
    setTimeout(() => setMessage(""), 3500);
  };

  const saveApp = async (app: Application) => {
    await store.saveApplication(app);
    setApps((list) => (list.some((a) => a.id === app.id) ? list.map((a) => (a.id === app.id ? app : a)) : [app, ...list]));
  };
  const removeApp = async (app: Application) => {
    if (!confirm(`Delete the ${app.company} application? This cannot be undone.`)) return;
    await store.deleteApplication(app.id);
    setApps((list) => list.filter((a) => a.id !== app.id));
    backToTab();
  };
  const duplicate = (app: Application) => {
    const now = today();
    setForm({
      app: { ...structuredClone(app), id: newId(), company: `${app.company} (copy)`, stage: "applied", history: [{ stage: "applied", date: now }], rounds: [], createdAt: now, updatedAt: now },
      isNew: true,
    });
    navigate(`${BASE}/new`);
  };
  const moveStage = (app: Application, stage: StageId) => saveApp(withStage(app, stage));

  const detail = route.kind === "app" && !route.edit ? apps.find((a) => a.id === route.id) : undefined;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur-lg">
        <div className="mx-auto flex max-w-[110rem] flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
          <a href="#" className="btn btn-ghost h-8 w-8 !p-0" aria-label="Back to portfolio">
            <Icon name="back" />
          </a>
          <PrivateNav current="applications" />
          <nav className="flex flex-wrap gap-1" aria-label="Sections">
            {TABS.map((t) => (
              <a
                key={t}
                href={tabHref(t)}
                aria-current={t === tab ? "page" : undefined}
                className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${t === tab ? "bg-violet/15 font-semibold text-ink" : "text-muted hover:text-ink"}`}
              >
                {t}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => downloadCsv(apps, resumes)} title="Opens in Excel or Google Sheets">
              Export CSV
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              title="Everything, including resume PDFs, as one file. Restore it on another browser or device."
              onClick={async () => download(await store.exportBackup(), `career-tracker-backup-${today()}.json`)}
            >
              Backup
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => restoreRef.current?.click()}>
              Restore
            </button>
            <input
              ref={restoreRef}
              type="file"
              accept="application/json"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file) return;
                try {
                  const result = await store.importBackup(file);
                  localStorage.setItem(SEEDED_KEY, today());
                  await reload();
                  flash(`Restored ${result.applications} applications and ${result.resumes} resumes.`);
                } catch (err) {
                  flash(`Restore failed: ${(err as Error).message}`);
                }
              }}
            />
            <a href={`${BASE}/new`} className="btn btn-primary btn-sm">
              + Add application
            </a>
            {onLock && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={onLock}>
                Lock
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[110rem] px-4 py-6 sm:px-6">
        {!KEY_HASH && (
          <p className="mb-4 text-xs text-muted">
            Dev mode: no passphrase set, so this page is not in production builds. Data is stored in this browser; use Backup to keep a copy.
          </p>
        )}
        {message && (
          <p role="status" className="mb-4 rounded-xl border border-violet/40 bg-violet/10 px-4 py-2.5 text-sm">
            {message}
          </p>
        )}
        {loaded && apps.length === 0 && route.kind !== "new" && (
          <EmptyState onLoadHistory={import.meta.env.DEV ? loadHistory : undefined} onRestore={() => restoreRef.current?.click()} />
        )}
        {!loaded ? (
          <p className="py-20 text-center text-sm text-muted">Loading...</p>
        ) : tab === "Overview" ? (
          <Overview apps={apps} onOpen={openDetail} onSave={saveApp} />
        ) : tab === "Applications" ? (
          <ApplicationTable
            apps={apps}
            resumes={resumes}
            onOpen={openDetail}
            onEdit={(a) => openEdit(a.id)}
            onDuplicate={duplicate}
            onDelete={removeApp}
            onStage={moveStage}
          />
        ) : tab === "Pipeline" ? (
          <Pipeline apps={apps} onOpen={openDetail} onStage={moveStage} />
        ) : tab === "Analytics" ? (
          <Analytics apps={apps} resumes={resumes} />
        ) : (
          <Resumes
            resumes={resumes}
            apps={apps}
            onSave={async (resume, file) => {
              if (file) await store.saveFile(resume.id, file);
              await store.saveResume(resume);
              await reload();
            }}
            onDelete={async (resume) => {
              await store.deleteResume(resume.id);
              await reload();
            }}
          />
        )}
      </main>

      {form && (
        <ApplicationForm
          initial={form.app}
          isNew={form.isNew}
          resumes={resumes}
          onClose={() => (route.kind === "app" ? navigate(`${BASE}/app/${encodeURIComponent(route.id)}`) : backToTab())}
          onSave={async (app) => {
            await saveApp(app);
            navigate(`${BASE}/app/${encodeURIComponent(app.id)}`);
            flash(`${form.isNew ? "Added" : "Saved"} ${app.company}.`);
          }}
        />
      )}
      {detail && !form && (
        <ApplicationDetail
          app={detail}
          resumes={resumes}
          onClose={backToTab}
          onEdit={() => openEdit(detail.id)}
          onDuplicate={() => duplicate(detail)}
          onDelete={() => removeApp(detail)}
          onUpdate={saveApp}
        />
      )}
    </div>
  );
}

// ---------- Empty state ----------

function EmptyState({ onLoadHistory, onRestore }: { onLoadHistory?: () => void; onRestore: () => void }) {
  return (
    <section className="card mb-5 p-6">
      <h2 className="font-display text-lg font-semibold">No applications in this browser yet</h2>
      <p className="mt-1 max-w-2xl text-sm text-muted">
        Your data is stored per browser and never uploaded, so the live site starts empty.
        {onLoadHistory
          ? " On your laptop you can load your saved application history in one click."
          : " To bring your applications here: on your laptop open localhost:5173/#/applications, click Backup, then click Restore below and pick that file."}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        {onLoadHistory && (
          <button type="button" className="btn btn-primary btn-sm" onClick={onLoadHistory}>
            Load my 40 applications
          </button>
        )}
        <button type="button" className={`btn btn-sm ${onLoadHistory ? "btn-ghost" : "btn-primary"}`} onClick={onRestore}>
          Restore from backup file
        </button>
        <a href="#/applications/new" className="btn btn-ghost btn-sm">
          + Add one manually
        </a>
      </div>
    </section>
  );
}

// ---------- Overview ----------

function Overview({ apps, onOpen, onSave }: { apps: Application[]; onOpen: (id: string) => void; onSave: (a: Application) => void }) {
  const r = rates(apps);
  const count = (stages: StageId[]) => apps.filter((a) => stages.includes(a.stage)).length;
  const due = apps
    .filter((a) => ["Overdue", "Due today"].includes(followUpStatus(a)))
    .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
  const soon = apps
    .filter((a) => followUpStatus(a) === "Pending" && a.followUpDate <= addDays(today(), 7))
    .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate));
  const interviewing = count(["assessment", "hr", "tech1", "tech2", "final"]);
  const upcoming = apps
    .flatMap((a) => [
      ...a.rounds.filter((x) => x.status === "Scheduled" && x.scheduledAt).map((x) => ({ app: a, name: x.name || x.type, when: x.scheduledAt })),
      ...(a.nextRound && a.nextRoundDate && !a.rounds.some((x) => x.name === a.nextRound) ? [{ app: a, name: a.nextRound, when: a.nextRoundDate }] : []),
    ])
    .filter((x) => x.when.slice(0, 10) >= today())
    .sort((a, b) => a.when.localeCompare(b.when));

  const of = (n: number) => `${pct(n, r.sent)}% of sent`;

  return (
    <div className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <Stat label="Total applications" value={apps.length} sub={`${r.sent} sent`} />
        <Stat label="Applied, awaiting reply" value={count(["applied", "email_sent"])} sub={of(count(["applied", "email_sent"]))} />
        <Stat label="Under review" value={count(["response"])} sub={`${r.responseRate}% response rate`} />
        <Stat label="Interviewing" value={interviewing} sub={`${r.interviewRate}% interview rate`} />
        <Stat label="Technical rounds" value={count(["tech1", "tech2"])} sub="Round 1 + Round 2" />
        <Stat label="HR rounds" value={count(["hr"])} />
        <Stat label="Offers received" value={count(["offer", "accepted"])} sub={`${r.offerRate}% offer rate`} />
        <Stat label="Rejected" value={count(["rejected"])} sub={of(count(["rejected"]))} />
        <Stat label="No response" value={count(["no_response"])} sub={`${r.silent} sent with no reply yet`} />
        <Stat label="Follow-ups due" value={due.length} sub={`${soon.length} more in the next 7 days`} tone={due.length ? "alert" : undefined} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Follow-ups due" hint="Overdue or due today. Mark done or push back 3 days.">
          {due.length === 0 ? (
            <p className="text-sm text-muted">Nothing due. {soon.length ? `Next: ${soon[0].company} on ${formatDate(soon[0].followUpDate)}.` : ""}</p>
          ) : (
            <ul className="divide-y divide-line">
              {due.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-2 py-2">
                  <button type="button" className="font-semibold hover:text-violet" onClick={() => onOpen(a.id)}>
                    {a.company}
                  </button>
                  <FollowUpChip status={followUpStatus(a)} date={a.followUpDate} />
                  <span className="text-xs text-muted">{formatDate(a.followUpDate)}</span>
                  <span className="ml-auto flex gap-1.5">
                    {a.contactEmail && (
                      <a className="btn btn-ghost btn-sm !py-1" href={`mailto:${a.contactEmail}?subject=${encodeURIComponent(`Following up: ${a.jobTitle || "application"}`)}`}>
                        Email
                      </a>
                    )}
                    <button type="button" className="btn btn-ghost btn-sm !py-1" onClick={() => onSave({ ...a, followUpDate: addDays(today(), 3), updatedAt: today() })}>
                      +3 days
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm !py-1" onClick={() => onSave({ ...a, followUpDone: true, updatedAt: today() })}>
                      Done
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Upcoming interviews" hint="Scheduled rounds and next-round dates.">
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted">No interviews scheduled yet. Add rounds from an application's Edit form.</p>
          ) : (
            <ul className="divide-y divide-line">
              {upcoming.map((u, i) => (
                <li key={i} className="flex items-center gap-3 py-2 text-sm">
                  <span className="w-28 shrink-0 tabular-nums text-muted">{formatDate(u.when)}</span>
                  <button type="button" className="font-semibold hover:text-violet" onClick={() => onOpen(u.app.id)}>
                    {u.app.company}
                  </button>
                  <span className="text-muted">{u.name}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Recently updated">
        <ul className="divide-y divide-line">
          {[...apps]
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.company.localeCompare(b.company))
            .slice(0, 8)
            .map((a) => (
              <li key={a.id} className="flex flex-wrap items-center gap-3 py-2 text-sm">
                <button type="button" className="font-semibold hover:text-violet" onClick={() => onOpen(a.id)}>
                  {a.company}
                </button>
                <span className="text-muted">{a.jobTitle}</span>
                <span className="ml-auto flex items-center gap-3">
                  <StageBadge stage={a.stage} />
                  <span className="w-24 text-right text-xs tabular-nums text-muted">{formatDate(a.updatedAt)}</span>
                </span>
              </li>
            ))}
        </ul>
      </Card>
    </div>
  );
}

// ---------- Table ----------

type SortKey = "company" | "jobTitle" | "stage" | "location" | "appliedDate" | "source" | "resume" | "followUpDate" | "updatedAt";

function ApplicationTable({
  apps,
  resumes,
  onOpen,
  onEdit,
  onDuplicate,
  onDelete,
  onStage,
}: {
  apps: Application[];
  resumes: ResumeVersion[];
  onOpen: (id: string) => void;
  onEdit: (a: Application) => void;
  onDuplicate: (a: Application) => void;
  onDelete: (a: Application) => void;
  onStage: (a: Application, s: StageId) => void;
}) {
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("");
  const [source, setSource] = useState("");
  const [resume, setResume] = useState("");
  const [follow, setFollow] = useState("");
  const [jobType, setJobType] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "appliedDate", dir: -1 });

  const resumeName = (id: string) => resumes.find((r) => r.id === id)?.name ?? "";
  const location = (a: Application) => [a.city, a.country].filter(Boolean).join(", ");

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const value = (a: Application): string => {
      switch (sort.key) {
        case "stage":
          return String(STAGES.findIndex((s) => s.id === a.stage)).padStart(2, "0");
        case "location":
          return location(a);
        case "resume":
          return resumeName(a.resumeId);
        default:
          return a[sort.key];
      }
    };
    return apps
      .filter(
        (a) =>
          (!q || [a.company, a.jobTitle, a.focus, a.notes, a.pitch, a.contactPerson, a.contactEmail, a.country, a.city].join(" ").toLowerCase().includes(q)) &&
          (!stage || (stage === "interviewing" ? isInterviewing(a) : a.stage === stage)) &&
          (!source || a.source === source) &&
          (!resume || a.resumeId === resume) &&
          (!follow || followUpStatus(a) === follow) &&
          (!jobType || a.jobType === jobType),
      )
      .sort((a, b) => value(a).localeCompare(value(b)) * sort.dir || a.company.localeCompare(b.company));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apps, query, stage, source, resume, follow, jobType, sort, resumes]);

  const filtered = query || stage || source || resume || follow || jobType;
  const sel = "rounded-lg border border-line bg-surface-solid px-2.5 py-2 text-sm text-ink focus:border-violet focus:outline-none";

  const Th = ({ k, children, className = "" }: { k: SortKey; children: string; className?: string }) => (
    <th className={`px-3 py-2.5 font-medium ${className}`} aria-sort={sort.key === k ? (sort.dir === 1 ? "ascending" : "descending") : undefined}>
      <button type="button" className="inline-flex items-center gap-1 hover:text-ink" onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (-s.dir as 1 | -1) : 1 }))}>
        {children}
        <span className="w-2 text-[0.6rem]">{sort.key === k ? (sort.dir === 1 ? "▲" : "▼") : ""}</span>
      </button>
    </th>
  );

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input className="field !w-64 !py-2 !text-sm" placeholder="Search company, role, notes..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search" />
        <select className={sel} value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Status filter">
          <option value="">All statuses</option>
          <option value="interviewing">Any interview stage</option>
          {STAGES.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>
        <select className={sel} value={source} onChange={(e) => setSource(e.target.value)} aria-label="Source filter">
          <option value="">All sources</option>
          {SOURCES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select className={sel} value={resume} onChange={(e) => setResume(e.target.value)} aria-label="Resume filter">
          <option value="">All resumes</option>
          {resumes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
        <select className={sel} value={follow} onChange={(e) => setFollow(e.target.value)} aria-label="Follow-up filter">
          <option value="">Any follow-up</option>
          {(["Overdue", "Due today", "Pending", "Completed"] as FollowUp[]).map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <select className={sel} value={jobType} onChange={(e) => setJobType(e.target.value)} aria-label="Job type filter">
          <option value="">All job types</option>
          {JOB_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        {filtered && (
          <button
            type="button"
            className="text-sm text-sky hover:underline"
            onClick={() => (setQuery(""), setStage(""), setSource(""), setResume(""), setFollow(""), setJobType(""))}
          >
            Clear
          </button>
        )}
        <span className="ml-auto text-sm text-muted">
          {rows.length} of {apps.length}
        </span>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full min-w-[68rem] text-sm">
          <thead className="border-b border-line text-left text-xs text-muted">
            <tr>
              <Th k="company">Company</Th>
              <Th k="jobTitle">Role</Th>
              <Th k="stage">Status</Th>
              <Th k="location">Location</Th>
              <Th k="appliedDate">Applied</Th>
              <Th k="source">Source</Th>
              <Th k="resume">Resume</Th>
              <th className="px-3 py-2.5 font-medium">Next round</th>
              <Th k="followUpDate">Follow-up</Th>
              <Th k="updatedAt">Updated</Th>
              <th className="px-3 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id} className="cursor-pointer border-b border-line transition-colors last:border-0 hover:bg-violet/5" onClick={() => onOpen(a.id)}>
                <td className="px-3 py-2.5">
                  <div className="font-semibold">{a.company}</div>
                  <div className="max-w-[16rem] truncate text-xs text-muted" title={a.focus}>
                    {a.focus}
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  {a.jobTitle}
                  {a.jobType && <div className="text-xs text-muted">{a.jobType}</div>}
                </td>
                <td className="px-3 py-2.5">
                  <StageSelect value={a.stage} onChange={(s) => onStage(a, s)} />
                </td>
                <td className="px-3 py-2.5">
                  {location(a)}
                  {a.workMode && <div className="text-xs text-muted">{a.workMode}</div>}
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">{formatDate(a.appliedDate)}</td>
                <td className="px-3 py-2.5">{a.source}</td>
                <td className="px-3 py-2.5">{resumeName(a.resumeId)}</td>
                <td className="px-3 py-2.5">
                  {a.nextRound}
                  {a.nextRoundDate && <div className="text-xs text-muted">{formatDate(a.nextRoundDate)}</div>}
                </td>
                <td className="px-3 py-2.5">
                  <FollowUpChip status={followUpStatus(a)} date={formatDate(a.followUpDate)} />
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 tabular-nums text-muted">{formatDate(a.updatedAt)}</td>
                <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end gap-2.5 text-xs">
                    <ExternalLink href={a.website}>Site</ExternalLink>
                    <ExternalLink href={a.postingUrl}>Job</ExternalLink>
                    <button type="button" className="text-sky hover:underline" onClick={() => onEdit(a)}>
                      Edit
                    </button>
                    <button type="button" className="text-sky hover:underline" onClick={() => onDuplicate(a)}>
                      Copy
                    </button>
                    <button type="button" className="text-red-500 hover:underline" onClick={() => onDelete(a)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={11} className="px-3 py-10 text-center text-muted">
                  {apps.length ? "No applications match these filters." : "No applications yet. Add your first one."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------- Pipeline ----------

function Pipeline({ apps, onOpen, onStage }: { apps: Application[]; onOpen: (id: string) => void; onStage: (a: Application, s: StageId) => void }) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOver] = useState<StageId | null>(null);
  const [hideEmpty, setHideEmpty] = useState(false);
  const columns = STAGES.filter((s) => !hideEmpty || apps.some((a) => a.stage === s.id));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-sm text-muted">
        <p>Drag a card to another stage, or change it with the menu on the card. Every move is kept in the stage history.</p>
        <label className="ml-auto flex items-center gap-2">
          <input type="checkbox" className="h-4 w-4 accent-violet-600" checked={hideEmpty} onChange={(e) => setHideEmpty(e.target.checked)} />
          Hide empty stages
        </label>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-4">
        {columns.map((s) => {
          const list = apps.filter((a) => a.stage === s.id);
          return (
            <section
              key={s.id}
              aria-label={s.label}
              onDragOver={(e) => (e.preventDefault(), setOver(s.id))}
              onDragLeave={() => setOver((o) => (o === s.id ? null : o))}
              onDrop={(e) => {
                e.preventDefault();
                const app = apps.find((a) => a.id === dragId);
                if (app) onStage(app, s.id);
                setDragId(null);
                setOver(null);
              }}
              className={`flex w-64 shrink-0 flex-col rounded-2xl border p-2 transition-colors ${over === s.id ? "border-violet bg-violet/10" : "border-line bg-surface"}`}
            >
              <h3 className="flex items-center justify-between px-1.5 py-1 text-sm font-semibold">
                {s.label}
                <span className="rounded-full bg-line px-2 text-xs tabular-nums">{list.length}</span>
              </h3>
              <div className="mt-1 flex max-h-[65dvh] min-h-16 flex-col gap-2 overflow-y-auto">
                {list.map((a) => (
                  <article
                    key={a.id}
                    draggable
                    onDragStart={() => setDragId(a.id)}
                    onDragEnd={() => setDragId(null)}
                    onClick={() => onOpen(a.id)}
                    className={`cursor-grab rounded-xl border border-line bg-surface-solid p-2.5 text-sm shadow-sm transition hover:border-violet/60 active:cursor-grabbing ${
                      dragId === a.id ? "opacity-50" : ""
                    }`}
                  >
                    <div className="font-semibold">{a.company}</div>
                    <div className="truncate text-xs text-muted">{[a.jobTitle, a.workMode].filter(Boolean).join(" · ")}</div>
                    {a.nextRound && (
                      <div className="mt-1 text-xs">
                        Next: {a.nextRound}
                        {a.nextRoundDate && ` · ${formatDate(a.nextRoundDate)}`}
                      </div>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <FollowUpChip status={followUpStatus(a)} date={formatDate(a.followUpDate)} />
                      <StageSelect value={a.stage} onChange={(st) => onStage(a, st)} className="max-w-[7.5rem]" />
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Export ----------

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function downloadCsv(apps: Application[], resumes: ResumeVersion[]) {
  const columns: [string, (a: Application) => string | number][] = [
    ["Company", (a) => a.company],
    ["Website", (a) => a.website],
    ["Product / Focus", (a) => a.focus],
    ["Job Title", (a) => a.jobTitle],
    ["Job Type", (a) => a.jobType],
    ["Country", (a) => a.country],
    ["City", (a) => a.city],
    ["Work Mode", (a) => a.workMode],
    ["Stipend / Salary", (a) => a.stipend],
    ["Application Date", (a) => a.appliedDate],
    ["Source", (a) => a.source],
    ["Contact Person", (a) => a.contactPerson],
    ["Contact Email", (a) => a.contactEmail],
    ["Application Email", (a) => a.applicationEmail],
    ["Job Posting URL", (a) => a.postingUrl],
    ["Resume Used", (a) => resumes.find((r) => r.id === a.resumeId)?.name ?? ""],
    ["Cover Letter", (a) => a.coverLetter],
    ["What I Pitched", (a) => a.pitch],
    ["Current Status", (a) => stageLabel(a.stage)],
    ["Next Interview Round", (a) => a.nextRound],
    ["Next Round Date", (a) => a.nextRoundDate],
    ["Last Updated", (a) => a.updatedAt],
    ["Next Follow-up", (a) => a.followUpDate],
    ["Follow-up Status", (a) => followUpStatus(a)],
    ["Interview Rounds", (a) => a.rounds.map((r) => `${r.name || r.type} (${r.status})`).join("; ")],
    ["Stage History", (a) => a.history.map((h) => `${h.date} ${stageLabel(h.stage)}`).join("; ")],
    ["Sent", (a) => (isSubmitted(a) ? "Yes" : "No")],
    ["Notes", (a) => a.notes],
  ];
  const cell = (v: string | number) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [columns.map(([h]) => cell(h)).join(","), ...apps.map((a) => columns.map(([, get]) => cell(get(a))).join(","))].join("\r\n");
  // The byte-order mark makes Excel read the file as UTF-8.
  download(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }), `applications-${today()}.csv`);
}
