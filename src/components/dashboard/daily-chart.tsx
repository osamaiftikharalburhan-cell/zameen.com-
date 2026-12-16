"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { DailyPoint } from "@/lib/queries/dashboard";

type DailyChartProps = {
  title: string;
  /** Unit for the tooltip and table, e.g. "inquiries". */
  unit: string;
  data: DailyPoint[];
  /** Columns for small daily counts; an area for a continuous measure like views. */
  kind: "column" | "area";
  /** Headline shown beside the title (e.g. the 30-day total). */
  total: number;
};

const dayLabel = new Intl.DateTimeFormat("en-PK", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDayLabel = new Intl.DateTimeFormat("en-PK", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function parseDay(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

// Chart colours come from theme tokens (validated for light and dark surfaces), never hard-coded.
const SERIES = "var(--chart-primary)";
const GRID = "var(--border)";
const TICK = { fill: "var(--muted-foreground)", fontSize: 11 };

function ChartTooltip({
  active,
  payload,
  unit,
}: {
  active?: boolean;
  payload?: readonly { payload?: DailyPoint }[];
  unit: string;
}) {
  const point = active ? payload?.[0]?.payload : undefined;
  if (!point) return null;
  return (
    <div className="rounded-md border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-md">
      <p className="text-muted-foreground">{fullDayLabel.format(parseDay(point.day))}</p>
      <p className="mt-0.5 flex items-center gap-1.5 font-semibold">
        <span aria-hidden className="size-2 rounded-full" style={{ background: SERIES }} />
        {point.value.toLocaleString("en-PK")} {unit}
      </p>
    </div>
  );
}

/**
 * One measure per day for the last 30 days. Single series, so the card title
 * names it (no legend). Hover shows the exact day and value; a table view is
 * available for screen readers and anyone who prefers numbers.
 */
export function DailyChart({ title, unit, data, kind, total }: DailyChartProps) {
  const max = Math.max(0, ...data.map((d) => d.value));
  const common = {
    data: [...data],
    margin: { top: 8, right: 4, bottom: 0, left: -20 },
  };
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke={GRID} strokeWidth={1} />
      <XAxis
        dataKey="day"
        tickFormatter={(day: string) => dayLabel.format(parseDay(day))}
        tick={TICK}
        tickLine={false}
        axisLine={{ stroke: GRID }}
        interval="preserveStartEnd"
        minTickGap={24}
      />
      <YAxis
        allowDecimals={false}
        domain={[0, max === 0 ? 4 : "auto"]}
        tick={TICK}
        tickLine={false}
        axisLine={false}
        width={44}
        tickFormatter={(v: number) => (v >= 10_000 ? `${Math.round(v / 1000)}K` : v.toLocaleString("en-PK"))}
      />
      <Tooltip
        cursor={kind === "column" ? { fill: "var(--muted)" } : { stroke: GRID, strokeWidth: 1 }}
        content={(props) => <ChartTooltip active={props.active} payload={props.payload} unit={unit} />}
      />
    </>
  );

  return (
    <figure className="rounded-xl border bg-card p-4 shadow-xs">
      <figcaption className="mb-3 flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{total.toLocaleString("en-PK")}</span> in 30 days
        </span>
      </figcaption>

      <div className="h-48" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          {kind === "column" ? (
            <BarChart {...common} barCategoryGap={2}>
              {axes}
              <Bar dataKey="value" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
            </BarChart>
          ) : (
            <AreaChart {...common}>
              {axes}
              <Area
                type="monotone"
                dataKey="value"
                stroke={SERIES}
                strokeWidth={2}
                fill={SERIES}
                fillOpacity={0.1}
                activeDot={{ r: 4, stroke: "var(--card)", strokeWidth: 2, fill: SERIES }}
                dot={false}
                isAnimationActive={false}
              />
            </AreaChart>
          )}
        </ResponsiveContainer>
      </div>

      <details className="mt-2 text-xs">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">Show as table</summary>
        <div className="mt-2 max-h-48 overflow-y-auto">
          <table className="w-full">
            <caption className="sr-only">
              {title}, last 30 days
            </caption>
            <thead className="text-left text-muted-foreground">
              <tr>
                <th scope="col" className="py-1 font-medium">
                  Day
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  {unit.charAt(0).toUpperCase() + unit.slice(1)}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {[...data].reverse().map((point) => (
                <tr key={point.day}>
                  <td className="py-1">{fullDayLabel.format(parseDay(point.day))}</td>
                  <td className="py-1 text-right tabular-nums">{point.value.toLocaleString("en-PK")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
