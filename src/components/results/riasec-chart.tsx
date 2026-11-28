"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useHydrated } from "@/lib/client/use-hydrated";

export interface RiasecDatum {
  name: string;
  /** null = not explored. */
  strength: number | null;
  answers: number;
}

/**
 * Single-series horizontal bars. Unexplored categories keep their row and say
 * so, instead of appearing as zero. A table below carries the same data.
 */
export function RiasecChart({ data }: { data: RiasecDatum[] }) {
  const hydrated = useHydrated();
  const rows = data.map((d) => ({ ...d, value: d.strength }));
  const valueText = (name: string) => {
    const strength = data.find((d) => d.name === name)?.strength;
    return strength === null || strength === undefined ? "Not explored" : String(strength);
  };
  return (
    <div className="space-y-3">
      <div className="h-72 w-full" aria-hidden>
        {hydrated && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 0, bottom: 0, left: 0 }} barCategoryGap={10}>
              <CartesianGrid horizontal={false} stroke="#e2e8f0" />
              <XAxis type="number" domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tick={{ fill: "#5b6b82", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" interval={0} width={98} tick={{ fill: "#0f172a", fontSize: 12 }} axisLine={{ stroke: "#cbd5e1" }} tickLine={false} />
              <Tooltip
                cursor={{ fill: "#f1f5f9" }}
                content={({ active, payload }) => {
                  const row = payload?.[0]?.payload as (typeof rows)[number] | undefined;
                  if (!active || !row) return null;
                  return (
                    <div className="rounded-lg border border-border bg-surface px-3 py-2 text-xs shadow-card">
                      <p className="font-semibold">{row.name}</p>
                      <p>{row.strength === null ? "Not explored yet" : `Provisional strength ${row.strength} of 100`}</p>
                      <p className="text-muted-foreground">Offered in {row.answers} answered question{row.answers === 1 ? "" : "s"}</p>
                    </div>
                  );
                }}
              />
              {/* A second axis prints every value, including 0 and "Not explored", which have no bar. */}
              <YAxis yAxisId="values" orientation="right" type="category" dataKey="name" width={88} tickFormatter={valueText}
                tick={{ fill: "#0f172a", fontSize: 12 }} axisLine={false} tickLine={false} />
              <Bar dataKey="value" fill="#4f46e5" radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
      <details className="text-sm">
        <summary className="cursor-pointer rounded text-primary-hover">Show as a table</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th className="py-1.5 font-medium">Interest type</th>
              <th className="py-1.5 text-right font-medium">Strength</th>
              <th className="py-1.5 text-right font-medium">Questions</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d) => (
              <tr key={d.name} className="border-b border-border last:border-0">
                <td className="py-1.5">{d.name}</td>
                <td className="py-1.5 text-right tabular-nums">{d.strength ?? "Not explored"}</td>
                <td className="py-1.5 text-right tabular-nums">{d.answers}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
