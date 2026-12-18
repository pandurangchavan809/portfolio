import { useMemo, useState } from "react";
import { Columns, Donut, Funnel, Meter, TableView } from "./charts";
import {
  STATUS_GROUPS,
  addDays,
  hasResponse,
  isSubmitted,
  monthKey,
  monthLabel,
  pct,
  rates,
  reachedInterview,
  reachedOffer,
  today,
  weekKey,
  type Application,
  type ResumeVersion,
} from "./model";
import { Card } from "./ui";

function RateTile({ label, value, detail, definition }: { label: string; value: number; detail: string; definition: string }) {
  return (
    <div className="card px-4 py-3.5" title={definition}>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{value}%</p>
      <p className="mt-0.5 text-xs text-muted">{detail}</p>
      <p className="mt-2 border-t border-line pt-2 text-[0.7rem] leading-snug text-muted">{definition}</p>
    </div>
  );
}

/** Performance of any grouping (resume, source): counts plus interview conversion. */
function breakdown(apps: Application[], keyOf: (a: Application) => string) {
  const groups = new Map<string, Application[]>();
  for (const a of apps.filter(isSubmitted)) {
    const key = keyOf(a) || "Not set";
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }
  return [...groups.entries()]
    .map(([name, list]) => ({
      name,
      total: list.length,
      responses: list.filter(hasResponse).length,
      interviews: list.filter(reachedInterview).length,
      offers: list.filter(reachedOffer).length,
      responseRate: pct(list.filter(hasResponse).length, list.length),
      interviewRate: pct(list.filter(reachedInterview).length, list.length),
    }))
    .sort((a, b) => b.total - a.total);
}

function PerformanceTable({ rows, first }: { rows: ReturnType<typeof breakdown>; first: string }) {
  if (!rows.length) return <p className="text-sm text-muted">No sent applications yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-sm tabular-nums">
        <thead>
          <tr className="text-left text-xs text-muted">
            <th className="py-1.5 pr-3 font-medium">{first}</th>
            <th className="py-1.5 pr-3 text-right font-medium">Applied</th>
            <th className="py-1.5 pr-3 text-right font-medium">Responses</th>
            <th className="py-1.5 pr-3 text-right font-medium">Interviews</th>
            <th className="py-1.5 pr-3 text-right font-medium">Offers</th>
            <th className="w-40 py-1.5 font-medium">Interview conversion</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name} className="border-t border-line">
              <td className="py-2 pr-3">{r.name}</td>
              <td className="py-2 pr-3 text-right">{r.total}</td>
              <td className="py-2 pr-3 text-right" title={`${r.responseRate}% response rate`}>
                {r.responses}
              </td>
              <td className="py-2 pr-3 text-right">{r.interviews}</td>
              <td className="py-2 pr-3 text-right">{r.offers}</td>
              <td className="py-2">
                <Meter value={r.interviewRate} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Analytics({ apps, resumes }: { apps: Application[]; resumes: ResumeVersion[] }) {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const r = useMemo(() => rates(apps), [apps]);

  const distribution = STATUS_GROUPS.map((g) => ({ label: g.label, value: apps.filter((a) => g.stages.includes(a.stage)).length }));

  const timeline = useMemo(() => {
    const sent = apps.filter(isSubmitted);
    if (period === "week") {
      // The last 12 weeks, ending this week, including empty weeks.
      const keys = Array.from({ length: 12 }, (_, i) => addDays(weekKey(today()), -7 * (11 - i)));
      return {
        categories: keys.map((k) => new Date(`${k}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short" })),
        values: keys.map((k) => sent.filter((a) => weekKey(a.appliedDate) === k).length),
      };
    }
    const months = [...new Set(sent.map((a) => monthKey(a.appliedDate)))].sort().slice(-12);
    return { categories: months.map(monthLabel), values: months.map((m) => sent.filter((a) => monthKey(a.appliedDate) === m).length) };
  }, [apps, period]);

  const monthly = useMemo(() => {
    const sent = apps.filter(isSubmitted);
    const months = [...new Set(sent.map((a) => monthKey(a.appliedDate)))].sort().slice(-12);
    const of = (m: string) => sent.filter((a) => monthKey(a.appliedDate) === m);
    return {
      categories: months.map(monthLabel),
      series: [
        { name: "Applications", values: months.map((m) => of(m).length) },
        { name: "Reached interview", values: months.map((m) => of(m).filter(reachedInterview).length) },
        { name: "Offers", values: months.map((m) => of(m).filter(reachedOffer).length) },
      ],
    };
  }, [apps]);

  const resumeName = (id: string) => {
    const found = resumes.find((x) => x.id === id);
    return found ? `${found.name} (${found.version})` : id ? "Deleted resume" : "";
  };

  return (
    <div className="grid gap-5">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <RateTile
          label="Response rate"
          value={r.responseRate}
          detail={`${r.responded} of ${r.sent} sent`}
          definition="Any real reply from the company (interest, an assessment, an interview, or a rejection). Silence does not count."
        />
        <RateTile
          label="Interview rate"
          value={r.interviewRate}
          detail={`${r.interviewed} of ${r.sent} sent`}
          definition="Reached at least an HR, technical, or final interview. Assessments alone do not count."
        />
        <RateTile label="Offer rate" value={r.offerRate} detail={`${r.offers} of ${r.sent} sent`} definition="Received an offer (accepted or not)." />
        <RateTile
          label="Rejection rate"
          value={r.rejectionRate}
          detail={`${r.rejected} of ${r.sent} sent · ${r.silent} still silent`}
          definition="Explicit rejections only. Unanswered applications are never counted as rejections."
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Application status" hint="Where every application stands right now.">
          <Donut data={distribution} center="applications" />
          <TableView head={["Status", "Applications"]} rows={distribution.map((d) => [d.label, d.value])} />
        </Card>
        <Card title="Interview funnel" hint="How many sent applications reached each stage at any point.">
          <Funnel
            steps={[
              { label: "Applied", value: r.sent },
              { label: "Responses", value: r.responded },
              { label: "Assessments", value: r.assessed },
              { label: "Interviews", value: r.interviewed },
              { label: "Final rounds", value: r.finals },
              { label: "Offers", value: r.offers },
            ]}
          />
        </Card>
      </div>

      <Card
        title="Applications sent"
        hint={period === "week" ? "Per week, last 12 weeks" : "Per month"}
        action={
          <div className="flex rounded-full border border-line p-0.5 text-xs" role="group" aria-label="Period">
            {(["week", "month"] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={period === p}
                onClick={() => setPeriod(p)}
                className={`rounded-full px-3 py-1 capitalize ${period === p ? "bg-violet/15 font-semibold" : "text-muted"}`}
              >
                {p}ly
              </button>
            ))}
          </div>
        }
      >
        <Columns categories={timeline.categories} series={[{ name: "Applications", values: timeline.values }]} />
      </Card>

      <Card title="Monthly performance" hint="By the month each application was sent: how many reached an interview and an offer.">
        <Columns categories={monthly.categories} series={monthly.series} />
      </Card>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Resume performance" hint="Which resume version gets replies and interviews.">
          <PerformanceTable rows={breakdown(apps, (a) => resumeName(a.resumeId))} first="Resume" />
        </Card>
        <Card title="Source performance" hint="LinkedIn vs websites vs referrals vs email outreach.">
          <PerformanceTable rows={breakdown(apps, (a) => a.source)} first="Source" />
        </Card>
      </div>
    </div>
  );
}
