"use client";

import { useState } from "react";

export type ColumnDatum = {
  key: string;
  /** Axis label under the column. */
  label: string;
  value: number;
  /** The value as text (tooltip, cap label, table). */
  display: string;
  /** Extra tooltip line, e.g. "34 מתוך 50 דיירים". */
  detail?: string;
};

type ColumnChartProps = {
  /** Names what the columns measure — used for the hidden table and screen readers. */
  title: string;
  data: ColumnDatum[];
  /** Top of the scale (e.g. 100 for percentages). Defaults to the largest value. */
  max?: number;
  /** A reference line, e.g. the project's signing target. */
  target?: { value: number; label: string };
};

const PLOT_HEIGHT = 180;

// A single-series column chart: thin columns from one baseline, the last value labeled on its cap, a tooltip on
// hover/focus for the rest, and a hidden table with every value.
export function ColumnChart({ title, data, max, target }: ColumnChartProps) {
  const [active, setActive] = useState<string | null>(null);
  const top = Math.max(max ?? 0, ...data.map((item) => item.value), target?.value ?? 0, 1);
  const height = (value: number) => Math.round((value / top) * PLOT_HEIGHT);
  const last = data.at(-1)?.key;

  return (
    <figure className="column-chart" style={{ margin: 0 }}>
      <div className="column-chart-plot" style={{ height: PLOT_HEIGHT }} aria-hidden="true">
        {target ? (
          <div className="column-chart-target" style={{ bottom: height(target.value) }}>
            <span>{target.label}</span>
          </div>
        ) : null}
        {data.map((item) => (
          <div
            key={item.key}
            className="column-chart-slot"
            tabIndex={0}
            onMouseEnter={() => setActive(item.key)}
            onMouseLeave={() => setActive(null)}
            onFocus={() => setActive(item.key)}
            onBlur={() => setActive(null)}
          >
            {item.key === last && active !== item.key ? (
              <span className="column-chart-cap" style={{ bottom: height(item.value) + 6 }}>
                {item.display}
              </span>
            ) : null}
            <div className="column-chart-bar" style={{ height: Math.max(height(item.value), item.value ? 3 : 0) }} />
            {active === item.key ? (
              <div className="column-chart-tooltip" style={{ bottom: height(item.value) + 10 }} role="tooltip">
                <strong>{item.display}</strong>
                <span>{item.label}</span>
                {item.detail ? <span className="muted">{item.detail}</span> : null}
              </div>
            ) : null}
          </div>
        ))}
      </div>
      <div className="column-chart-axis" aria-hidden="true">
        {data.map((item) => (
          <span key={item.key}>{item.label}</span>
        ))}
      </div>
      <table className="visually-hidden">
        <caption>{title}</caption>
        <tbody>
          {data.map((item) => (
            <tr key={item.key}>
              <th scope="row">{item.label}</th>
              <td>
                {item.display}
                {item.detail ? ` (${item.detail})` : ""}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
