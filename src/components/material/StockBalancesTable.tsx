import { useMemo, useState } from "react";
import { FaArrowDownShortWide, FaArrowUpWideShort, FaDownload, FaFilter, FaPrint, FaTableList, FaXmark } from "react-icons/fa6";
import type { StockBalance } from "../../api/materials";
import { formatQty } from "../../utils/format";
import { Card, CardHeader, btn } from "../ui";

interface Props {
  balances: StockBalance[];
  uom: string | null;
  /** Division picked in the chart; the table shows only its rows. */
  region: string | null;
  onClearRegion: () => void;
  onDownloadCsv: (rows: StockBalance[]) => void;
}

type SortKey = "region" | "province" | "costCentre" | "gradeCd" | "qtyOnHand" | "reorderQty" | "unitPrice" | "totalValue";

const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: "region", label: "Division" },
  { key: "province", label: "Province" },
  { key: "costCentre", label: "Cost centre" },
  { key: "gradeCd", label: "Grade code" },
  { key: "qtyOnHand", label: "Quantity on hand", numeric: true },
  { key: "reorderQty", label: "Reorder quantity", numeric: true },
  { key: "unitPrice", label: "Unit value", numeric: true },
  { key: "totalValue", label: "Total value", numeric: true },
];

const valueOf = (b: StockBalance) => (b.unitPrice == null ? null : b.unitPrice * b.qtyOnHand);

/** Stock balances per cost centre, as in MIS, with filtering, sorting and totals. */
export default function StockBalancesTable({ balances, uom, region, onClearRegion, onDownloadCsv }: Props) {
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" } | null>(null);

  const rows = useMemo(() => {
    const f = filter.trim().toLowerCase();
    let out = balances.filter((b) => (!region || b.region === region) &&
      (!f || [b.region, b.province, b.costCentre, b.gradeCd].some((v) => v?.toLowerCase().includes(f))));
    if (sort) {
      const { key, dir } = sort;
      out = [...out].sort((a, b) => {
        const x = key === "totalValue" ? valueOf(a) : a[key];
        const y = key === "totalValue" ? valueOf(b) : b[key];
        const c = typeof x === "number" && typeof y === "number" ? x - y : String(x ?? "").localeCompare(String(y ?? ""));
        return dir === "asc" ? c : -c;
      });
    }
    return out;
  }, [balances, region, filter, sort]);

  const totalQty = rows.reduce((s, b) => s + (b.qtyOnHand ?? 0), 0);
  const totalReorder = rows.reduce((s, b) => s + (b.reorderQty ?? 0), 0);
  const totalValue = rows.reduce((s, b) => s + (valueOf(b) ?? 0), 0);
  const hasPrice = rows.some((b) => b.unitPrice != null);
  const filtered = Boolean(region || filter.trim());

  function toggleSort(key: SortKey, numeric?: boolean) {
    setSort((s) => (s?.key !== key ? { key, dir: numeric ? "desc" : "asc" } : { key, dir: s.dir === "asc" ? "desc" : "asc" }));
  }

  return (
    <Card label="Stock balances" accent="sky">
      <CardHeader
        accent="sky"
        icon={<FaTableList className="h-4 w-4" aria-hidden />}
        title="Stock balances by cost centre"
        subtitle={
          <span className="tabular">
            {filtered ? `${rows.length} of ${balances.length}` : balances.length} cost centre{balances.length === 1 ? "" : "s"}
          </span>
        }
        actions={
          <>
            <div className="relative">
              <FaFilter className="pointer-events-none absolute left-3 top-1/2 h-3 w-3 -translate-y-1/2 text-ink-400" aria-hidden />
              <label htmlFor="balance-filter" className="sr-only">
                Filter cost centres
              </label>
              <input
                id="balance-filter"
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter rows"
                maxLength={40}
                className="w-44 rounded-lg border border-ink-300 bg-ink-50 py-2 pl-8 pr-3 text-xs text-ink-800 placeholder:text-ink-400 focus:border-brand-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-700/10"
              />
            </div>
            <button type="button" onClick={() => onDownloadCsv(rows)} disabled={rows.length === 0} className={`${btn.base} ${btn.secondary} ${btn.sm}`}>
              <FaDownload className="h-3 w-3" aria-hidden /> CSV
            </button>
            <button type="button" onClick={() => window.print()} className={`${btn.base} ${btn.secondary} ${btn.sm}`}>
              <FaPrint className="h-3 w-3" aria-hidden /> Print / PDF
            </button>
          </>
        }
      />

      {region && (
        <div className="flex items-center gap-2 border-b border-ink-200 bg-brand-50/50 px-5 py-2 text-xs text-ink-600">
          Showing division
          <span className="inline-flex items-center gap-1 rounded-md border border-brand-200 bg-white py-0.5 pl-2 pr-1 font-semibold text-brand-700">
            {region}
            <button type="button" onClick={onClearRegion} aria-label={`Show all divisions instead of ${region}`} className="rounded p-0.5 hover:bg-brand-50 print:hidden">
              <FaXmark className="h-3 w-3" aria-hidden />
            </button>
          </span>
        </div>
      )}

      <div className="max-h-[560px] overflow-auto print:max-h-none print:overflow-visible">
        <table className="w-full min-w-[960px] text-sm print:min-w-0 print:text-[11px]">
          <thead className="sticky top-0 z-10 print:static bg-ink-50 shadow-[inset_0_-1px_0_var(--color-ink-200)]">
            <tr>
              {COLUMNS.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={active ? (sort!.dir === "asc" ? "ascending" : "descending") : "none"}
                    className={`whitespace-nowrap px-5 py-2.5 print:px-2 print:py-1.5 text-[11px] font-bold uppercase tracking-wider text-ink-500 ${c.numeric ? "text-right" : "text-left"}`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key, c.numeric)}
                      className={`inline-flex items-center gap-1.5 uppercase hover:text-ink-800 ${active ? "text-ink-800" : ""}`}
                    >
                      {c.label}
                      {active &&
                        (sort!.dir === "asc" ? <FaArrowUpWideShort className="h-3 w-3" aria-hidden /> : <FaArrowDownShortWide className="h-3 w-3" aria-hidden />)}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-5 py-10 text-center text-sm text-ink-500">
                  {balances.length === 0 ? "No cost centre holds stock of this material." : "No cost centre matches this filter."}
                </td>
              </tr>
            ) : (
              rows.map((b, i) => (
                <tr key={`${b.costCentre}-${b.gradeCd}-${i}`} className="transition-colors hover:bg-brand-50/40">
                  <td className="whitespace-nowrap px-5 py-2.5 print:px-2 print:py-1.5">
                    <span className="rounded-md bg-ink-100 px-2 py-0.5 text-xs font-semibold text-ink-700">{b.region ?? "-"}</span>
                  </td>
                  <td className="whitespace-nowrap px-5 py-2.5 print:px-2 print:py-1.5 text-ink-700">{b.province ?? "-"}</td>
                  <td className="px-5 py-2.5 print:px-2 print:py-1.5 text-ink-800">{b.costCentre ?? "-"}</td>
                  <td className="whitespace-nowrap px-5 py-2.5 print:px-2 print:py-1.5 text-ink-700">{b.gradeCd ?? "-"}</td>
                  <td className={`whitespace-nowrap px-5 py-2.5 print:px-2 print:py-1.5 text-right font-semibold tabular ${b.qtyOnHand > 0 ? "text-ink-900" : "text-ink-400"}`}>
                    {formatQty(b.qtyOnHand)}
                  </td>
                  <td className="whitespace-nowrap px-5 py-2.5 print:px-2 print:py-1.5 text-right text-ink-600 tabular">{formatQty(b.reorderQty)}</td>
                  <td className="whitespace-nowrap px-5 py-2.5 print:px-2 print:py-1.5 text-right text-ink-600 tabular">{formatQty(b.unitPrice)}</td>
                  <td className="whitespace-nowrap px-5 py-2.5 print:px-2 print:py-1.5 text-right font-semibold text-ink-900 tabular">{formatQty(valueOf(b))}</td>
                </tr>
              ))
            )}
          </tbody>
          {rows.length > 0 && (
            <tfoot className="sticky bottom-0 print:static bg-ink-50 shadow-[inset_0_1px_0_var(--color-ink-200)]">
              <tr className="font-bold text-ink-900">
                <td colSpan={4} className="px-5 py-3 print:px-2 print:py-1.5 text-xs uppercase tracking-wider text-ink-600">
                  Total{filtered ? " (shown rows)" : ""}
                  {uom ? ` · ${uom}` : ""}
                </td>
                <td className="px-5 py-3 print:px-2 print:py-1.5 text-right tabular">{formatQty(totalQty)}</td>
                <td className="px-5 py-3 print:px-2 print:py-1.5 text-right text-ink-700 tabular">{formatQty(totalReorder)}</td>
                <td className="px-5 py-3 print:px-2 print:py-1.5" />
                <td className="px-5 py-3 print:px-2 print:py-1.5 text-right tabular">{hasPrice ? formatQty(totalValue) : "-"}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </Card>
  );
}
