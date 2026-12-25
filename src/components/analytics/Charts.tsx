import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, XAxis, YAxis } from "recharts";
import { EmptyState } from "@/components/common/States";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { cn } from "@/lib/utils";

const PALETTE = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--chart-6)"];

export interface Series {
  key: string;
  label: string;
  color?: string;
}

function toConfig(series: Series[]): ChartConfig {
  const config: ChartConfig = {};
  series.forEach((s, i) => {
    config[s.key] = { label: s.label, color: s.color ?? PALETTE[i % PALETTE.length] ?? "var(--chart-1)" };
  });
  return config;
}

function isEmpty(data: object[], series: Series[]): boolean {
  return data.every((row) => series.every((s) => !(row as Record<string, unknown>)[s.key]));
}

interface TrendProps {
  data: object[];
  xKey: string;
  series: Series[];
  variant?: "area" | "line" | "bar";
  stacked?: boolean;
  className?: string;
}

/** Time-series chart (area, line or bar) with tooltip and legend. */
export function TrendChart({ data, xKey, series, variant = "area", stacked, className }: TrendProps) {
  if (data.length === 0 || isEmpty(data, series)) return <EmptyState title="No data for this period" className="py-10" />;
  const config = toConfig(series);
  const axes = (
    <>
      <CartesianGrid vertical={false} strokeDasharray="3 3" />
      <XAxis dataKey={xKey} tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
      <YAxis tickLine={false} axisLine={false} width={28} allowDecimals={false} />
      <ChartTooltip content={<ChartTooltipContent />} />
      <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
    </>
  );
  return (
    <ChartContainer config={config} className={cn("aspect-auto h-64 w-full", className)}>
      {variant === "bar" ? (
        <BarChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
          {axes}
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} fill={`var(--color-${s.key})`} radius={[4, 4, 0, 0]} maxBarSize={28} {...(stacked ? { stackId: "a" } : {})} />
          ))}
        </BarChart>
      ) : variant === "line" ? (
        <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
          {axes}
          {series.map((s) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={`var(--color-${s.key})`} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
          ))}
        </LineChart>
      ) : (
        <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
          {axes}
          {series.map((s) => (
            <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={`var(--color-${s.key})`} fill={`var(--color-${s.key})`} fillOpacity={0.12} strokeWidth={2} />
          ))}
        </AreaChart>
      )}
    </ChartContainer>
  );
}

/** Donut chart with a legend that lists values. */
export function DonutChart({ data, nameKey, valueKey }: { data: Record<string, string | number>[]; nameKey: string; valueKey: string }) {
  const total = data.reduce((s, d) => s + Number(d[valueKey] ?? 0), 0);
  if (total === 0) return <EmptyState title="No data for this period" className="py-10" />;
  const config: ChartConfig = {};
  data.forEach((d, i) => {
    config[String(d[nameKey])] = { label: String(d[nameKey]), color: PALETTE[i % PALETTE.length] ?? "var(--chart-1)" };
  });
  return (
    <div className="grid items-center gap-4 sm:grid-cols-2">
      <ChartContainer config={config} className="mx-auto aspect-square h-52">
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent hideLabel />} />
          <Pie data={data} dataKey={valueKey} nameKey={nameKey} innerRadius={56} outerRadius={84} paddingAngle={2} strokeWidth={0}>
            {data.map((d, i) => (
              <Cell key={String(d[nameKey])} fill={PALETTE[i % PALETTE.length] ?? "var(--chart-1)"} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul className="space-y-2 text-sm">
        {data.map((d, i) => {
          const value = Number(d[valueKey] ?? 0);
          return (
            <li key={String(d[nameKey])} className="flex items-center gap-2">
              <span className="size-2.5 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} aria-hidden />
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{String(d[nameKey])}</span>
              <span className="font-medium tabular">{value}</span>
              <span className="w-10 text-right text-xs tabular text-muted-foreground">{Math.round((value / total) * 100)}%</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Horizontal funnel: each stage as a bar relative to the first stage. */
export function FunnelBars({ data }: { data: { stage: string; value: number }[] }) {
  const top = data[0]?.value ?? 0;
  if (top === 0) return <EmptyState title="No data for this period" className="py-10" />;
  return (
    <ol className="space-y-2.5">
      {data.map((d, i) => {
        const percent = Math.round((d.value / top) * 100);
        return (
          <li key={d.stage}>
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="text-foreground">{d.stage}</span>
              <span className="tabular text-muted-foreground"><span className="font-semibold text-foreground">{d.value}</span> · {percent}%</span>
            </div>
            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${Math.max(percent, 2)}%`, opacity: 1 - i * 0.11 }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}
