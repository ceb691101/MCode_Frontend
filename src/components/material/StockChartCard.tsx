import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Label, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, type LabelProps, type TooltipProps } from "recharts";
import type { NameType, ValueType } from "recharts/types/component/DefaultTooltipContent";
import { FaBoxOpen } from "react-icons/fa6";
import { formatQty } from "../../utils/format";
import { Card, CardHeader, type Accent } from "../ui";

export interface ChartItem {
  label: string;
  qty: number;
}

type ChartType = "pie" | "donut" | "bar";

interface Props {
  title: string;
  listTitle: string;
  items: ChartItem[];
  colors: string[];
  emptyText: string;
  uom?: string | null;
  /** If given, slices, bars and legend rows can be clicked to select an item. */
  onSelect?: (label: string | null) => void;
  selected?: string | null;
  accent?: Accent;
}

const TYPES: { value: ChartType; label: string }[] = [
  { value: "donut", label: "Donut" },
  { value: "pie", label: "Pie" },
  { value: "bar", label: "Bar" },
];

/** Chart (donut / pie / bar) with a legend that shows each item's quantity and share of the total. */
export default function StockChartCard({ title, listTitle, items, colors, emptyText, uom, onSelect, selected, accent }: Props) {
  const [type, setType] = useState<ChartType>("donut");
  const total = items.reduce((sum, i) => sum + i.qty, 0);
  const allZero = items.length > 0 && items.every((i) => i.qty === 0);
  const selectable = Boolean(onSelect);
  const color = (i: number) => colors[i % colors.length];
  const dimmed = (label: string) => selected != null && selected !== label;
  const toggle = (label: string) => onSelect?.(selected === label ? null : label);

  const tooltip = ({ active, payload }: TooltipProps<ValueType, NameType>) => {
    const item = payload?.[0]?.payload as ChartItem | undefined;
    return active && item ? (
      <div className="rounded-lg border border-ink-200 bg-white px-3 py-2 text-xs shadow-lg">
        <div className="font-semibold text-ink-800">{item.label}</div>
        <div className="tabular text-ink-600">
          {formatQty(item.qty)} {uom ?? ""} · {total > 0 ? ((item.qty / total) * 100).toFixed(1) : "0.0"}%
        </div>
      </div>
    ) : null;
  };

  return (
    <Card label={title} accent={accent} className="flex flex-col print:break-inside-avoid">
      <CardHeader
        accent={accent}
        title={title}
        subtitle={
          items.length > 0 && !allZero ? (
            <>
              Total <span className="font-semibold text-ink-700 tabular">{formatQty(total)}</span> {uom ?? ""}
              {selectable && <span className="print:hidden"> · click a slice to filter</span>}
            </>
          ) : undefined
        }
        actions={
          <div role="radiogroup" aria-label="Chart type" className="inline-flex rounded-lg border border-ink-200 bg-ink-50 p-0.5">
            {TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={type === t.value}
                onClick={() => setType(t.value)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  type === t.value ? "bg-white text-brand-700 shadow-card" : "text-ink-500 hover:text-ink-800"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      {items.length === 0 || allZero ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 px-6 py-14 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-ink-100 text-ink-400">
            <FaBoxOpen className="h-5 w-5" aria-hidden />
          </span>
          <p className="text-sm font-medium text-ink-700">{items.length === 0 ? emptyText : "There is no stock of this material here."}</p>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-4 p-5 sm:flex-row print:items-center print:p-4">
          <div className="relative h-[250px] w-full min-w-0 sm:flex-1 print:h-[190px]">
            <ResponsiveContainer width="100%" height="100%">
              {type === "bar" ? (
                <BarChart data={items} margin={{ top: 8, right: 8, left: 0, bottom: items.length > 6 ? 40 : 0 }}>
                  <CartesianGrid vertical={false} stroke="#e6ebf2" />
                  <XAxis
                    dataKey="label"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "#d3dbe6" }}
                    interval={0}
                    angle={items.length > 6 ? -40 : 0}
                    textAnchor={items.length > 6 ? "end" : "middle"}
                    tick={{ fill: "#5b6676" }}
                  />
                  <YAxis fontSize={11} tickLine={false} axisLine={false} width={56} tick={{ fill: "#7c8798" }} tickFormatter={(v: number) => Intl.NumberFormat("en", { notation: "compact" }).format(v)} />
                  <Tooltip content={tooltip} cursor={{ fill: "#f4f7fa" }} />
                  <Bar dataKey="qty" radius={[6, 6, 0, 0]} maxBarSize={44} onClick={(d: ChartItem) => selectable && toggle(d.label)} className={selectable ? "cursor-pointer" : ""}>
                    {items.map((item, i) => (
                      <Cell key={item.label} fill={color(i)} fillOpacity={dimmed(item.label) ? 0.3 : 1} />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <PieChart>
                  <Pie
                    data={items}
                    dataKey="qty"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={type === "donut" ? "62%" : 0}
                    outerRadius="92%"
                    paddingAngle={type === "donut" && items.length > 1 ? 2 : 0}
                    stroke="#fff"
                    strokeWidth={2}
                    isAnimationActive={false}
                    onClick={(d: { payload: ChartItem }) => selectable && toggle(d.payload.label)}
                    className={selectable ? "cursor-pointer" : ""}
                  >
                    {items.map((item, i) => (
                      <Cell key={item.label} fill={color(i)} fillOpacity={dimmed(item.label) ? 0.3 : 1} />
                    ))}
                    {type === "donut" && (
                      <Label
                        position="center"
                        content={(props: LabelProps) => (
                          <DonutCenter
                            viewBox={props.viewBox}
                            caption={selected ?? "Total"}
                            value={formatQty(selected ? (items.find((i) => i.label === selected)?.qty ?? 0) : total)}
                            uom={uom}
                          />
                        )}
                      />
                    )}
                  </Pie>
                  <Tooltip content={tooltip} />
                </PieChart>
              )}
            </ResponsiveContainer>
          </div>

          <div className="flex w-full flex-col sm:w-[230px]">
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-ink-500">{listTitle}</h3>
              {selectable && selected && (
                <button type="button" onClick={() => onSelect?.(null)} className="text-xs font-semibold text-brand-700 hover:underline print:hidden">
                  Show all
                </button>
              )}
            </div>
            <ul className="-mx-2 max-h-[240px] space-y-0.5 overflow-y-auto print:max-h-none print:overflow-visible">
              {items.map((item, i) => {
                const share = total > 0 ? (item.qty / total) * 100 : 0;
                const body = (
                  <>
                    <span className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color(i) }} />
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-ink-800">{item.label}</span>
                      <span className="text-[11px] text-ink-600 tabular">{formatQty(item.qty)}</span>
                      <span className="w-11 text-right text-[11px] font-semibold text-ink-500 tabular">{share.toFixed(1)}%</span>
                    </span>
                    <span className="mt-1 block h-1 overflow-hidden rounded-full bg-ink-100">
                      <span className="block h-full rounded-full" style={{ width: `${share}%`, backgroundColor: color(i) }} />
                    </span>
                  </>
                );
                const rowClass = `block w-full rounded-lg px-2 py-1.5 text-left transition-colors ${dimmed(item.label) ? "opacity-45" : ""}`;
                return (
                  <li key={item.label}>
                    {selectable ? (
                      <button
                        type="button"
                        onClick={() => toggle(item.label)}
                        aria-pressed={selected === item.label}
                        className={`${rowClass} ${selected === item.label ? "bg-brand-50 ring-1 ring-brand-200" : "hover:bg-ink-50"}`}
                      >
                        {body}
                      </button>
                    ) : (
                      <div className={rowClass}>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}
    </Card>
  );
}

/**
 * Text in the hole of the donut. Drawn inside the chart (SVG), so it shrinks together with the
 * chart (narrow screens, print / PDF), and the font size is chosen so the figure always fits the hole.
 */
function DonutCenter({ viewBox, caption, value, uom }: { viewBox: LabelProps["viewBox"]; caption: string; value: string; uom?: string | null }) {
  const vb = (viewBox ?? {}) as { cx?: number; cy?: number; innerRadius?: number };
  const cx = vb.cx ?? 0;
  const cy = vb.cy ?? 0;
  const inner = vb.innerRadius ?? 0;
  if (inner < 20) return null;
  // Usable width inside the ring is about 1.6 x the inner radius; digits are about 0.6 em wide.
  const size = Math.max(8, Math.min(20, (inner * 1.6) / (value.length * 0.6)));
  const small = Math.max(7, Math.min(11, size * 0.6));
  return (
    <g pointerEvents="none">
      <text x={cx} y={cy - size * 0.85} textAnchor="middle" fontSize={small} fontWeight={600} letterSpacing="0.06em" fill="#7c8798">
        {caption.toUpperCase()}
      </text>
      <text x={cx} y={cy + size * 0.35} textAnchor="middle" fontSize={size} fontWeight={700} fill="#1a212c" style={{ fontVariantNumeric: "tabular-nums" }}>
        {value}
      </text>
      {uom && (
        <text x={cx} y={cy + size * 0.35 + small * 1.5} textAnchor="middle" fontSize={small} fill="#7c8798">
          {uom}
        </text>
      )}
    </g>
  );
}
