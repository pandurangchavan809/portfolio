import "@fontsource/source-sans-3/400.css";
import "@fontsource/source-sans-3/400-italic.css";
import "@fontsource/source-sans-3/700.css";
import "@fontsource/source-sans-3/700-italic.css";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon } from "../components/ui";
import { CERT_OPTIONS, ROLE_IDS, projectInfo, roles, withNewProjects, type Draft, type DraftProject, type RoleId } from "./data";
import { matchKeywords } from "./keywords";
import { toLatex } from "./latex";
import { PrivateGate, PrivateNav } from "../private/Gate";
import { KEY_HASH } from "../private/lock";
import { useHash } from "../private/useHash";
import { buildResume, resumeText, type Resume } from "./model";

const STORE_KEY = "resume-studio:v2";

type Saved = { role: RoleId; company: string; jd: string; drafts: Partial<Record<RoleId, Draft>> };

function loadSaved(): Saved {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE_KEY) ?? "null") as Saved | null;
    if (saved && ROLE_IDS.includes(saved.role)) return saved;
  } catch {
    // Fall through to defaults.
  }
  return { role: "ai", company: "", jd: "", drafts: {} };
}

export default function Studio() {
  return <PrivateGate>{(onLock) => <Workspace onLock={onLock} />}</PrivateGate>;
}

function Workspace({ onLock }: { onLock?: () => void }) {
  const [saved, setSaved] = useState(loadSaved);
  const { company, jd } = saved;
  // Routes: #/studio opens the last role used; #/studio/ai, /ml, /ds, /swe, /backend, /devops open that role.
  const hashRole = useHash().split("/")[2] as RoleId | undefined;
  const urlRole = hashRole && ROLE_IDS.includes(hashRole) ? hashRole : undefined;
  const role = urlRole ?? saved.role;
  useEffect(() => {
    if (urlRole) setSaved((s) => (s.role === urlRole ? s : { ...s, role: urlRole }));
  }, [urlRole]);
  const draft = useMemo(() => withNewProjects(saved.drafts[role] ?? roles[role].draft, role), [saved.drafts, role]);

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(saved));
    } catch {
      // Storage full or blocked: edits still work for this visit.
    }
  }, [saved]);

  const patch = (next: Partial<Saved>) => setSaved((s) => ({ ...s, ...next }));
  const edit = (next: Partial<Draft>) => setSaved((s) => ({ ...s, drafts: { ...s.drafts, [role]: { ...draft, ...next } } }));

  const resume = useMemo(() => buildResume(draft), [draft]);
  const latex = useMemo(() => toLatex(resume), [resume]);
  const matches = useMemo(() => matchKeywords(jd, resumeText(resume)), [jd, resume]);
  const fileName = ["Pandurang_Chavan", roles[role].label, company]
    .filter(Boolean)
    .join("_")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="z-20 shrink-0 border-b border-line bg-bg/85 backdrop-blur-lg">
        <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
          <a href="#" className="btn btn-ghost h-8 w-8 !p-0" aria-label="Back to portfolio">
            <Icon name="back" />
          </a>
          <PrivateNav current="studio" />
          <nav className="flex flex-wrap gap-1.5" aria-label="Role">
            {ROLE_IDS.map((id) => (
              <a
                key={id}
                href={`#/studio/${id}`}
                aria-current={id === role ? "page" : undefined}
                className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                  id === role ? "border-violet bg-violet/15 font-semibold text-ink" : "border-line text-muted hover:text-ink"
                }`}
              >
                {roles[id].label}
                {saved.drafts[id] && <span className="ml-1 text-violet" title="Edited">•</span>}
              </a>
            ))}
          </nav>
          {onLock && (
            <button type="button" onClick={onLock} className="btn btn-ghost btn-sm ml-auto">
              Lock
            </button>
          )}
        </div>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-2">
        <div className="flex flex-col gap-4 p-4 lg:min-h-0 lg:overflow-y-auto">
          {!KEY_HASH && (
            <p className="text-xs text-muted">
              Dev mode: no passphrase is set, so this studio is not included in production builds. See src/studio/README.md.
            </p>
          )}
          <JobMatch jd={jd} onJd={(v) => patch({ jd: v })} matches={matches} />
          <Editor role={role} draft={draft} edit={edit} onReset={() => setSaved((s) => ({ ...s, drafts: { ...s.drafts, [role]: undefined } }))} />
        </div>

        <div className="flex min-h-[90dvh] flex-col border-line lg:min-h-0 lg:border-l">
          <Exporter latex={latex} fileName={fileName} company={company} onCompany={(c) => patch({ company: c })} />
          <Preview resume={resume} />
        </div>
      </div>
    </div>
  );
}

function Panel({ title, hint, children, action }: { title: string; hint?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-semibold">{title}</h2>
          {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
        </div>
        {action}
      </div>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

function Area({ value, onChange, rows, label }: { value: string; onChange: (v: string) => void; rows: number; label: string }) {
  return (
    <textarea aria-label={label} className="field resize-y !py-2 !text-[0.82rem] leading-relaxed" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
  );
}

function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input type="checkbox" className="h-4 w-4 accent-violet-600" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}

function Editor({ role, draft, edit, onReset }: { role: RoleId; draft: Draft; edit: (d: Partial<Draft>) => void; onReset: () => void }) {
  const setProject = (id: string, next: Partial<DraftProject>) => edit({ projects: draft.projects.map((q) => (q.id === id ? { ...q, ...next } : q)) });
  const move = (index: number, by: number) => {
    const next = [...draft.projects];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    edit({ projects: next });
  };
  const note = roles[role].note;
  const included = draft.projects.filter((p) => p.include).length;

  return (
    <div className="flex flex-col gap-4">
      {note && <p className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">{note}</p>}

      <Panel
        title="Header"
        hint="A headline that repeats the job title is one of the strongest ATS signals."
        action={
          <button type="button" onClick={() => confirm(`Reset the ${roles[role].label} resume to its template?`) && onReset()} className="btn btn-ghost btn-sm shrink-0">
            Reset role
          </button>
        }
      >
        <input aria-label="Headline" className="field !py-2 !text-sm" value={draft.headline} onChange={(e) => edit({ headline: e.target.value })} />
        <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2">
          <Toggle checked={draft.showHeadline} onChange={(v) => edit({ showHeadline: v })}>
            Show headline
          </Toggle>
          <Toggle checked={draft.showPhone} onChange={(v) => edit({ showPhone: v })}>
            Show phone
          </Toggle>
          <Toggle checked={draft.compact} onChange={(v) => edit({ compact: v })}>
            Compact
          </Toggle>
        </div>
      </Panel>

      <Panel title="Summary" hint="Mention the exact job title and the company's stack where it is true.">
        <Area label="Summary" rows={5} value={draft.summary} onChange={(v) => edit({ summary: v })} />
      </Panel>

      <Panel title="Technical skills" hint='One category per line: "Label: skill, skill". Put the job’s must-haves first.'>
        <Area label="Technical skills" rows={10} value={draft.skills} onChange={(v) => edit({ skills: v })} />
      </Panel>

      <Panel title="Experience: AI Intern, Visteon" hint="One bullet per line. **double asterisks** for bold.">
        <Area label="Experience bullets" rows={5} value={draft.experience} onChange={(v) => edit({ experience: v })} />
      </Panel>

      <Panel title={`Projects (${included} selected)`} hint="Top 3 for this role are ticked. New portfolio projects appear here automatically.">
        <ul className="flex flex-col gap-2.5">
          {draft.projects.map((p, i) => (
            <li key={p.id} className={`rounded-xl border border-line p-3 ${p.include ? "" : "opacity-60"}`}>
              <div className="flex items-center gap-2">
                <Toggle checked={p.include} onChange={(v) => setProject(p.id, { include: v })}>
                  <span className="font-semibold">{projectInfo[p.id]?.name}</span>
                </Toggle>
                <div className="ml-auto flex gap-1">
                  <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="btn btn-ghost h-7 w-7 !p-0 disabled:opacity-30" aria-label="Move up">
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={i === draft.projects.length - 1}
                    onClick={() => move(i, 1)}
                    className="btn btn-ghost h-7 w-7 !p-0 disabled:opacity-30"
                    aria-label="Move down"
                  >
                    ↓
                  </button>
                </div>
              </div>
              {p.include && (
                <div className="mt-2 grid gap-2">
                  <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
                    <input aria-label="Tech stack" className="field !py-1.5 !text-xs" value={p.stack} onChange={(e) => setProject(p.id, { stack: e.target.value })} />
                    <input aria-label="Link text" className="field !py-1.5 !text-xs" value={p.linkLabel} onChange={(e) => setProject(p.id, { linkLabel: e.target.value })} />
                  </div>
                  <Area label={`${projectInfo[p.id]?.name} bullets`} rows={3} value={p.bullets} onChange={(v) => setProject(p.id, { bullets: v })} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="Certifications" hint="Same layout as your original: bullet 1, bullet 2, and bullet 3 with two certificates joined by &.">
        <div className="grid gap-2 sm:grid-cols-2">
          {(["Bullet 1", "Bullet 2", "Bullet 3 (first)", "Bullet 3 (second)"] as const).map((label, i) => (
            <label key={label} className="grid gap-1 text-xs text-muted">
              {label}
              <select
                className="field !py-1.5 !text-sm"
                value={draft.certSlots[i]}
                onChange={(e) => {
                  const next = [...draft.certSlots] as Draft["certSlots"];
                  next[i] = e.target.value;
                  edit({ certSlots: next });
                }}
              >
                <option value="">None</option>
                {CERT_OPTIONS.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </Panel>

      <Panel title="Leadership & achievements">
        <Area label="Leadership and achievements" rows={2} value={draft.achievements} onChange={(v) => edit({ achievements: v })} />
      </Panel>
    </div>
  );
}

/** Posts a form in a new tab, so the response (a PDF or an editor) opens there. */
function postForm(action: string, fields: Record<string, string>) {
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  form.target = "_blank";
  form.enctype = "multipart/form-data";
  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("textarea");
    input.name = name;
    input.value = value;
    form.appendChild(input);
  }
  form.style.display = "none";
  document.body.appendChild(form);
  form.submit();
  form.remove();
}

function Exporter({ latex, fileName, company, onCompany }: { latex: string; fileName: string; company: string; onCompany: (c: string) => void }) {
  const [copied, setCopied] = useState(false);

  const downloadTex = () => {
    const url = URL.createObjectURL(new Blob([latex], { type: "application/x-tex" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${fileName}.tex` });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
      <input
        aria-label="Company, used in the file name"
        className="field !w-36 !py-1.5 !text-sm"
        placeholder="Company"
        value={company}
        onChange={(e) => onCompany(e.target.value)}
      />
      <button
        type="button"
        className="btn btn-primary btn-sm"
        title={`Compiles with pdfLaTeX on texlive.net and opens the PDF in a new tab. Save it as ${fileName}.pdf`}
        onClick={() => postForm("https://texlive.net/cgi-bin/latexcgi", { "filecontents[]": latex, "filename[]": "document.tex", engine: "pdflatex", return: "pdf" })}
      >
        Compile PDF
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => postForm("https://www.overleaf.com/docs", { encoded_snip: encodeURIComponent(latex), snip_name: `${fileName}.tex`, engine: "pdflatex" })}
      >
        Overleaf
      </button>
      <button type="button" className="btn btn-ghost btn-sm" onClick={downloadTex}>
        .tex
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={async () => {
          await navigator.clipboard.writeText(latex);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
      <span className="truncate font-mono text-[0.7rem] text-muted" title="Save the compiled PDF with this name">
        {fileName}.pdf
      </span>
    </div>
  );
}

/** Renders **bold** spans. */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part))}
    </>
  );
}

// The preview mirrors latex.ts in points (letter page, Source Sans at the same sizes and spacing),
// so a line that wraps here almost always wraps in the PDF too.
const PAGE_W = 816; // 8.5in at 96 px/in
const PAGE_H = 1056; // 11in

function Section({ title, compact, children }: { title: string; compact: boolean; children: ReactNode }) {
  return (
    <section style={{ marginTop: compact ? "4pt" : "6pt" }}>
      <div style={{ borderTop: "0.7pt solid #a6a6a6", paddingTop: "3pt", marginBottom: "2pt", fontSize: "12.5pt", lineHeight: "15pt", color: "#1f4e79" }}>{title}</div>
      {children}
    </section>
  );
}

function Bullets({ items, compact, mayWrap }: { items: string[]; compact: boolean; mayWrap?: boolean }) {
  return (
    <ul style={{ margin: compact ? "1pt 0" : "2pt 0" }}>
      {items.map((item, i) => (
        <li key={i} className="relative" style={{ paddingLeft: "0.3in", marginTop: i && !compact ? "1pt" : 0 }}>
          <span className="absolute" style={{ right: "calc(100% - 0.2in)" }}>
            •
          </span>
          <span data-line={mayWrap ? undefined : ""}>
            <Rich text={item} />
          </span>
        </li>
      ))}
    </ul>
  );
}

function Preview({ resume: r }: { resume: Resume }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  const [wraps, setWraps] = useState<string[]>([]);
  const [overflow, setOverflow] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(() => {
      const pad = 24;
      setScale(Math.max(0.2, Math.min((box.clientWidth - pad) / PAGE_W, (box.clientHeight - pad) / PAGE_H)));
    });
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  // After layout (and once the fonts load), find lines that wrap and content that runs past the page.
  useLayoutEffect(() => {
    let cancelled = false;
    const check = () => {
      const page = pageRef.current;
      const content = contentRef.current;
      if (cancelled || !page || !content) return;
      const wrapped: string[] = [];
      page.querySelectorAll<HTMLElement>("[data-line]").forEach((el) => {
        const lineCount = new Set([...el.getClientRects()].map((rect) => Math.round(rect.top))).size;
        const isWrapped = lineCount > 1;
        el.style.background = isWrapped ? "rgb(239 68 68 / 0.18)" : "";
        if (isWrapped) wrapped.push(el.textContent ?? "");
      });
      setWraps(wrapped);
      const style = getComputedStyle(page);
      setOverflow(content.offsetHeight > page.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) + 1);
    };
    check();
    document.fonts.ready.then(check);
    return () => {
      cancelled = true;
    };
  }, [r]);

  const link = (text: string) => <span style={{ color: "#0563c1", textDecoration: "underline" }}>{text}</span>;
  const pipe = <span style={{ color: "#7f7f7f" }}> | </span>;
  const c = r.compact;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 px-4 pt-2 text-xs" aria-live="polite">
        {overflow && <p className="font-semibold text-red-500">Runs onto a 2nd page: tick Compact, untick a project, or trim a line.</p>}
        {wraps.length > 0 ? (
          <p className="text-amber-500" title={wraps.join("\n")}>
            {wraps.length} line{wraps.length > 1 ? "s wrap" : " wraps"} onto a second line (highlighted). Shorten {wraps.length > 1 ? "them" : "it"} to keep one-line bullets.
          </p>
        ) : (
          !overflow && <p className="text-emerald-500">One page, every line fits on one line.</p>
        )}
      </div>
      <div ref={boxRef} className="grid min-h-0 flex-1 place-items-center overflow-hidden p-3">
        <div style={{ width: PAGE_W * scale, height: PAGE_H * scale }} className="shadow-2xl shadow-black/40">
          <article
            ref={pageRef}
            className="origin-top-left overflow-hidden bg-white text-black"
            style={{
              width: PAGE_W,
              height: PAGE_H,
              transform: `scale(${scale})`,
              padding: `${c ? "0.35in" : "0.45in"} 0.5in ${c ? "0.3in" : "0.4in"}`,
              fontFamily: '"Source Sans 3", sans-serif',
              fontSize: c ? "9.5pt" : "10pt",
              lineHeight: c ? "11.4pt" : "12pt",
            }}
          >
            <div ref={contentRef}>
              <div style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: "22pt", lineHeight: "26pt", color: "#1f4e79" }}>{r.name}</div>
              {r.headline && <div style={{ marginTop: "1pt", fontSize: "11.5pt", lineHeight: "14pt", color: "#1f4e79" }}>{r.headline}</div>}
              <div style={{ marginTop: "2pt" }}>
                <span data-line>
                  {r.contact.map((item, i) => (
                    <span key={item.text}>
                      {i > 0 && pipe}
                      {item.url && !item.url.startsWith("mailto:") && !item.url.startsWith("tel:") ? link(item.text) : item.text}
                    </span>
                  ))}
                </span>
              </div>

              {r.summary && (
                <Section title="Summary" compact={c}>
                  <Rich text={r.summary} />
                </Section>
              )}

              <Section title="Education" compact={c}>
                <div className="flex justify-between gap-4">
                  <span>
                    <strong>{r.education.degree}</strong> – {r.education.school}
                  </span>
                  <span className="shrink-0">{r.education.period}</span>
                </div>
                <div>
                  CGPA: <strong>{r.education.cgpa}</strong>
                </div>
              </Section>

              <Section title="Technical Skills" compact={c}>
                <Bullets compact={c} items={r.skills.map((s) => (s.label ? `**${s.label}:** ${s.items}` : s.items))} />
              </Section>

              <Section title="Experience" compact={c}>
                <div className="flex justify-between gap-4">
                  <span style={{ color: "#1f4e79" }}>
                    {r.job.title} | {r.job.company}
                  </span>
                  <em className="shrink-0">
                    {r.job.period} | {r.job.location}
                  </em>
                </div>
                <Bullets compact={c} items={r.experience} />
              </Section>

              {r.projects.length > 0 && (
                <Section title="Projects" compact={c}>
                  {r.projects.map((p) => (
                    <div key={p.name}>
                      <span data-line>
                        <strong>{p.name}</strong> – <em style={{ color: "#1f4e79" }}>{p.stack}</em> <span style={{ color: "#ed7d31" }}>|</span>{" "}
                        <strong>
                          <em>Project Link:</em>
                        </strong>{" "}
                        {link(p.linkLabel)}
                      </span>
                      <Bullets compact={c} items={p.bullets} />
                    </div>
                  ))}
                </Section>
              )}

              {r.certifications.length > 0 && (
                <Section title="Certifications" compact={c}>
                  <Bullets compact={c} items={r.certifications} mayWrap />
                </Section>
              )}
              {r.achievements.length > 0 && (
                <Section title="Leadership & Achievements" compact={c}>
                  <Bullets compact={c} items={r.achievements} mayWrap />
                </Section>
              )}
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}

function JobMatch({ jd, onJd, matches }: { jd: string; onJd: (v: string) => void; matches: ReturnType<typeof matchKeywords> }) {
  const hit = matches.filter((m) => m.inResume);
  const missing = matches.filter((m) => !m.inResume);
  const score = matches.length ? Math.round((hit.length / matches.length) * 100) : 0;

  return (
    <Panel
      title="Job description match"
      hint="Paste the job post. Missing keywords can go in your skills (or the Currently Learning line)."
      action={
        matches.length > 0 && (
          <span className={`font-display text-2xl font-semibold ${score >= 80 ? "text-emerald-500" : score >= 50 ? "text-amber-500" : "text-red-500"}`}>{score}%</span>
        )
      }
    >
      <Area label="Job description" rows={3} value={jd} onChange={onJd} />
      {jd.trim() && matches.length === 0 && <p className="mt-2 text-sm text-muted">No known skill keywords found in this text.</p>}
      {missing.length > 0 && (
        <div className="mt-2.5">
          <p className="text-xs font-semibold text-muted">Missing ({missing.length})</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {missing.map((m) => (
              <span key={m.label} className="chip !border-red-500/40 !text-red-500">
                {m.label}
              </span>
            ))}
          </div>
        </div>
      )}
      {hit.length > 0 && (
        <div className="mt-2.5">
          <p className="text-xs font-semibold text-muted">Covered ({hit.length})</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {hit.map((m) => (
              <span key={m.label} className="chip !border-emerald-500/40 !text-emerald-500">
                {m.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}
