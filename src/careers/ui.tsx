import type { ReactNode } from "react";
import { seriesColor } from "./charts";
import { STAGES, STATUS_GROUPS, stageLabel, type FollowUp, type StageId } from "./model";

const groupIndex = (stage: StageId) => STATUS_GROUPS.findIndex((g) => g.stages.includes(stage));

/** Stage name with its status-group color as a dot (identity never rides on color alone). */
export function StageBadge({ stage }: { stage: StageId }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-line px-2 py-0.5 text-xs">
      <span className="h-2 w-2 rounded-full" style={{ background: seriesColor(groupIndex(stage)) }} />
      {stageLabel(stage)}
    </span>
  );
}

export function StageSelect({ value, onChange, className = "" }: { value: StageId; onChange: (s: StageId) => void; className?: string }) {
  return (
    <select
      aria-label="Status"
      value={value}
      onChange={(e) => onChange(e.target.value as StageId)}
      onClick={(e) => e.stopPropagation()}
      className={`rounded-lg border border-line bg-surface-solid px-2 py-1 text-xs text-ink focus:border-violet focus:outline-none ${className}`}
    >
      {STAGES.map((s) => (
        <option key={s.id} value={s.id}>
          {s.label}
        </option>
      ))}
    </select>
  );
}

const FOLLOW_STYLE: Record<Exclude<FollowUp, "">, string> = {
  Overdue: "border-red-500/40 text-red-600 dark:text-red-400",
  "Due today": "border-amber-500/50 text-amber-700 dark:text-amber-400",
  Pending: "border-line text-muted",
  Completed: "border-emerald-500/40 text-emerald-700 dark:text-emerald-400",
};
const FOLLOW_ICON: Record<Exclude<FollowUp, "">, string> = { Overdue: "!", "Due today": "●", Pending: "○", Completed: "✓" };

export function FollowUpChip({ status, date }: { status: FollowUp; date?: string }) {
  if (!status) return <span className="text-xs text-muted">–</span>;
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs ${FOLLOW_STYLE[status]}`} title={date}>
      <span aria-hidden="true">{FOLLOW_ICON[status]}</span>
      {status}
    </span>
  );
}

export function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`grid gap-1 text-xs text-muted ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      {children}
    </label>
  );
}

export const inputClass = "field !py-2 !text-sm";

export function Select<T extends string>({ value, options, onChange, placeholder }: { value: T | ""; options: readonly T[]; onChange: (v: T | "") => void; placeholder: string }) {
  return (
    <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value as T | "")}>
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export function Card({ title, hint, action, children, className = "" }: { title?: string; hint?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h2 className="font-display text-base font-semibold">{title}</h2>}
            {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: string; tone?: "alert" }) {
  return (
    <div className={`card px-4 py-3.5 ${tone === "alert" ? "!border-red-500/40" : ""}`}>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  if (!href) return null;
  const url = /^https?:\/\//.test(href) ? href : `https://${href}`;
  return (
    <a href={url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} className="text-sky underline-offset-2 hover:underline">
      {children}
    </a>
  );
}
