import { useState, type ReactNode } from "react";

/**
 * Small SVG charts for the tracker. Colors come from the --series-N slots in index.css (a validated
 * colorblind-safe order, assigned in fixed order and never cycled); text always uses the page's ink
 * tokens. Every chart has a hover tooltip and a table view.
 */

export const seriesColor = (i: number) => `var(--series-${(i % 8) + 1})`;

type Tip = { x: number; y: number; content: ReactNode } | null;

function useTip() {
  const [tip, setTip] = useState<Tip>(null);
  const show = (e: React.MouseEvent, content: ReactNode) => {
    const box = (e.currentTarget as Element).closest("[data-chart]")!.getBoundingClientRect();
    setTip({ x: e.clientX - box.left, y: e.clientY - box.top, content });
  };
  const node = tip && (
    <div
      className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded-lg border border-line bg-surface-solid px-2.5 py-1.5 text-xs shadow-lg"
      style={{ left: tip.x, top: tip.y }}
    >
      {tip.content}
    </div>
  );
  return { show, hide: () => setTip(null), node };
}

function Swatch({ i }: { i: number }) {
  return <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: seriesColor(i) }} />;
}

export function Legend({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
      {items.map((label, i) => (
        <span key={label} className="inline-flex items-center gap-1.5">
          <Swatch i={i} />
          {label}
        </span>
      ))}
    </div>
  );
}

/** A collapsed table that carries every value a chart shows. */
export function TableView({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <details className="mt-3 text-xs">
      <summary className="cursor-pointer text-muted hover:text-ink">Table view</summary>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full tabular-nums">
          <thead>
            <tr className="text-left text-muted">
              {head.map((h) => (
                <th key={h} className="py-1 pr-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-t border-line">
                {row.map((cell, j) => (
                  <td key={j} className="py-1 pr-3">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

// ---------- Donut ----------

export function Donut({ data, center }: { data: { label: string; value: number }[]; center: string }) {
  const tip = useTip();
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = 70;
  const width = 22;
  let angle = -Math.PI / 2;

  const arc = (start: number, end: number) => {
    const large = end - start > Math.PI ? 1 : 0;
    const [x1, y1, x2, y2] = [Math.cos(start) * r, Math.sin(start) * r, Math.cos(end) * r, Math.sin(end) * r];
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
  };

  return (
    <div data-chart className="relative flex flex-wrap items-center gap-6">
      <svg viewBox="-100 -100 200 200" className="h-48 w-48 shrink-0" role="img" aria-label={`Status distribution of ${total} applications`}>
        {total === 0 && <circle r={r} fill="none" stroke="var(--grid)" strokeWidth={width} />}
        {data.map((d, i) => {
          if (!d.value) return null;
          const sweep = (d.value / total) * Math.PI * 2;
          const start = angle;
          angle += sweep;
          const content = (
            <>
              <b>{d.label}</b>: {d.value} ({Math.round((d.value / total) * 100)}%)
            </>
          );
          return sweep >= Math.PI * 2 - 1e-6 ? (
            <circle key={d.label} r={r} fill="none" stroke={seriesColor(i)} strokeWidth={width} onMouseMove={(e) => tip.show(e, content)} onMouseLeave={tip.hide} />
          ) : (
            <path
              key={d.label}
              d={arc(start, start + sweep)}
              fill="none"
              stroke={seriesColor(i)}
              strokeWidth={width}
              onMouseMove={(e) => tip.show(e, content)}
              onMouseLeave={tip.hide}
            />
          );
        })}
        {/* 2px surface gaps between segments */}
        {total > 0 &&
          data.filter((d) => d.value).length > 1 &&
          data.reduce<number[]>((acc, d) => (d.value ? [...acc, (acc.at(-1) ?? -Math.PI / 2) + (d.value / total) * Math.PI * 2] : acc), []).map((a, i) => (
            <line key={i} x1={Math.cos(a) * (r - 12)} y1={Math.sin(a) * (r - 12)} x2={Math.cos(a) * (r + 12)} y2={Math.sin(a) * (r + 12)} stroke="var(--surface-solid)" strokeWidth={2} />
          ))}
        <text textAnchor="middle" y={4} className="fill-ink font-display" fontSize={28} fontWeight={600}>
          {total}
        </text>
        <text textAnchor="middle" y={24} className="fill-muted" fontSize={11}>
          {center}
        </text>
      </svg>
      <ul className="grid gap-1.5 text-sm">
        {data.map((d, i) => (
          <li key={d.label} className="flex items-center gap-2">
            <Swatch i={i} />
            <span className="text-muted">{d.label}</span>
            <span className="ml-auto pl-4 font-semibold tabular-nums">{d.value}</span>
          </li>
        ))}
      </ul>
      {tip.node}
    </div>
  );
}

// ---------- Columns (one or more series, one axis) ----------

function niceMax(v: number) {
  if (v <= 4) return Math.max(v, 1);
  const pow = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 2.5, 5, 10].map((m) => m * pow).find((m) => m >= v) ?? 10 * pow) as number;
}

/** Rect with a 4px rounded top, square at the baseline. */
const columnPath = (x: number, y: number, w: number, h: number) => {
  const r = Math.min(4, w / 2, h);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
};

export function Columns({ categories, series }: { categories: string[]; series: { name: string; values: number[] }[] }) {
  const tip = useTip();
  const W = 640;
  const H = 220;
  const pad = { l: 32, r: 8, t: 12, b: 28 };
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(f * max)).filter((v, i, a) => a.indexOf(v) === i);
  const band = (W - pad.l - pad.r) / Math.max(1, categories.length);
  const barW = Math.min(24, (band * 0.7) / series.length - 2);
  const y = (v: number) => pad.t + (H - pad.t - pad.b) * (1 - v / max);
  const labelEvery = Math.ceil(categories.length / 12);

  return (
    <div data-chart className="relative">
      {series.length > 1 && (
        <div className="mb-2">
          <Legend items={series.map((s) => s.name)} />
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={series.map((s) => s.name).join(", ")}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke={t ? "var(--grid)" : "var(--axis)"} strokeWidth={1} />
            <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={11} className="fill-muted tabular-nums">
              {t}
            </text>
          </g>
        ))}
        {categories.map((cat, ci) => {
          const groupW = series.length * (barW + 2) - 2;
          const x0 = pad.l + ci * band + (band - groupW) / 2;
          return (
            <g key={cat}>
              {series.map((s, si) => {
                const v = s.values[ci];
                const content = (
                  <>
                    <b>{cat}</b>
                    {series.map((t, ti) => (
                      <div key={t.name} className="flex items-center gap-1.5">
                        <Swatch i={ti} /> {t.name}: {t.values[ci]}
                      </div>
                    ))}
                  </>
                );
                return (
                  <g key={s.name} onMouseMove={(e) => tip.show(e, content)} onMouseLeave={tip.hide}>
                    {/* Hit target taller than the mark */}
                    <rect x={x0 + si * (barW + 2)} y={pad.t} width={barW} height={H - pad.t - pad.b} fill="transparent" />
                    {v > 0 && <path d={columnPath(x0 + si * (barW + 2), y(v), barW, y(0) - y(v))} fill={seriesColor(si)} />}
                  </g>
                );
              })}
              {ci % labelEvery === 0 && (
                <text x={pad.l + ci * band + band / 2} y={H - 8} textAnchor="middle" fontSize={11} className="fill-muted">
                  {cat}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      {tip.node}
      <TableView head={["Period", ...series.map((s) => s.name)]} rows={categories.map((c, i) => [c, ...series.map((s) => s.values[i])])} />
    </div>
  );
}

// ---------- Funnel (horizontal bars, one series) ----------

export function Funnel({ steps }: { steps: { label: string; value: number }[] }) {
  const tip = useTip();
  const top = Math.max(1, steps[0]?.value ?? 1);
  return (
    <div data-chart className="relative">
      <ul className="grid gap-2.5">
        {steps.map((s, i) => {
          const share = Math.round((s.value / top) * 1000) / 10;
          const prev = i ? steps[i - 1].value : 0;
          const content = (
            <>
              <b>{s.label}</b>: {s.value} ({share}% of {steps[0].label.toLowerCase()})
              {i > 0 && <div>{prev ? Math.round((s.value / prev) * 1000) / 10 : 0}% of previous step</div>}
            </>
          );
          return (
            <li key={s.label} className="grid grid-cols-[8.5rem_1fr] items-center gap-3" onMouseMove={(e) => tip.show(e, content)} onMouseLeave={tip.hide}>
              <span className="text-sm text-muted">
                {s.label} <span className="text-xs">({share}%)</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="h-5 rounded-r" style={{ width: `${Math.max(s.value ? 1.5 : 0, (s.value / top) * 85)}%`, background: seriesColor(0) }} />
                <span className="text-sm font-semibold tabular-nums">{s.value}</span>
              </span>
            </li>
          );
        })}
      </ul>
      {tip.node}
      <TableView head={["Stage", "Applications", "% of first"]} rows={steps.map((s) => [s.label, s.value, `${Math.round((s.value / top) * 1000) / 10}%`])} />
    </div>
  );
}

/** A thin inline bar for table cells (percentages). */
export function Meter({ value }: { value: number }) {
  return (
    <span className="inline-flex w-full items-center gap-2">
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full" style={{ width: `${Math.min(100, value)}%`, background: seriesColor(0) }} />
      </span>
      <span className="w-11 text-right tabular-nums">{value}%</span>
    </span>
  );
}
