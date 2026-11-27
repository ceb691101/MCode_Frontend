import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { FaArrowLeft, FaBuilding, FaChevronRight, FaCoins, FaCubes, FaLayerGroup, FaMapLocationDot, FaRotateRight, FaWarehouse } from "react-icons/fa6";
import { ApiError } from "../api/client";
import { getMaterialDetails, type MaterialDetailsReport, type StockBalance } from "../api/materials";
import MaterialList from "../components/material/MaterialList";
import MaterialSearch from "../components/material/MaterialSearch";
import StockChartCard from "../components/material/StockChartCard";
import StockBalancesTable from "../components/material/StockBalancesTable";
import { ACCENTS, Alert, EdlLogo, PAGE_WIDTH, btn, type Accent } from "../components/ui";
import { APP_NAME, APP_VERSION, COPYRIGHT } from "../config/app";
import { downloadCsv } from "../utils/csv";
import { formatLkr, formatQty, regionOfProvince } from "../utils/format";

/* Chart colours: bright, clearly different hues that stay readable on white and in print. */
const REGION_COLORS = ["#6366F1", "#0EA5E9", "#10B981", "#F59E0B", "#F43F5E"];
const PROVINCE_COLORS = ["#6366F1", "#0EA5E9", "#10B981", "#F59E0B", "#F43F5E", "#8B5CF6", "#14B8A6", "#F97316", "#EC4899", "#84CC16", "#06B6D4", "#A855F7"];

/** Material details report (ported from MIS): stock by division and province, and balances per cost centre. */
export default function MaterialDetailsPage() {
  const { matCd } = useParams<{ matCd?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  /** Search and page of the material list this report was opened from (?q=&page=). */
  const listSearch = (location.state as { listSearch?: string } | null)?.listSearch ?? "";
  const [report, setReport] = useState<MaterialDetailsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setReport(null);
    setSelectedRegion(null);
    setError(null);
    if (!matCd) return;
    const controller = new AbortController();
    setLoading(true);
    getMaterialDetails(matCd, controller.signal)
      .then(setReport)
      .catch((e) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof ApiError ? e.message : "The report could not be loaded. Check your connection and try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [matCd, reload]);

  const regionItems = useMemo(() => (report?.regions ?? []).map((r) => ({ label: r.region, qty: r.qtyOnHand })), [report]);
  const provinceItems = useMemo(
    () =>
      (report?.provinces ?? [])
        .filter((p) => !selectedRegion || regionOfProvince(p.province) === selectedRegion)
        .map((p) => ({ label: p.province, qty: p.qtyOnHand })),
    [report, selectedRegion],
  );

  const kpis = useMemo(() => {
    if (!report) return null;
    return {
      total: report.regions.reduce((s, r) => s + r.qtyOnHand, 0),
      divisions: report.regions.filter((r) => r.qtyOnHand > 0).length,
      provinces: report.provinces.filter((p) => p.qtyOnHand > 0).length,
      costCentres: report.balances.filter((b) => b.qtyOnHand > 0).length,
      totalValue: report.balances.reduce((s, b) => s + (b.unitPrice ?? 0) * b.qtyOnHand, 0),
    };
  }, [report]);

  function exportCsv(rows: StockBalance[]) {
    if (!report) return;
    const m = report.material;
    downloadCsv(`StockBalances_${m.matCd}_${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Material stock balances"],
      ["Material", `${m.matCd} - ${m.matNm}`],
      ["Generated", new Date(report.generatedAt).toLocaleString()],
      ...(selectedRegion ? [["Division", selectedRegion]] : []),
      [],
      ["Division", "Province", "Cost centre", "Grade code", "Quantity on hand", "Reorder quantity", "Unit value", "Total value", "Unit of measure"],
      ...rows.map((b) => [
        b.region, b.province, b.costCentre, b.gradeCd, b.qtyOnHand, b.reorderQty,
        b.unitPrice, b.unitPrice == null ? null : b.unitPrice * b.qtyOnHand, b.uom ?? m.uom,
      ]),
    ]);
  }

  return (
    <div className={`${PAGE_WIDTH} py-6`}>
      {/* Page header */}
      <div className="mb-6 print:hidden">
        <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1.5 text-xs text-ink-500">
          <span>Reports</span>
          <FaChevronRight className="h-2.5 w-2.5" aria-hidden />
          {matCd ? (
            <>
              <Link to={`/material-details${listSearch}`} className="hover:text-brand-700 hover:underline">
                Material details
              </Link>
              <FaChevronRight className="h-2.5 w-2.5" aria-hidden />
              <span className="font-medium text-ink-700">{report?.material.matCd ?? matCd.toUpperCase()}</span>
            </>
          ) : (
            <span className="font-medium text-ink-700">Material details</span>
          )}
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-900">Material details</h1>
            <p className="mt-1 text-sm text-ink-500">
              {matCd ? "Stock on hand across divisions, provinces and cost centres." : "Choose a material to see its stock across divisions, provinces and cost centres."}
            </p>
          </div>
          {matCd && (
            <Link to={`/material-details${listSearch}`} className={`${btn.base} ${btn.secondary} ${btn.sm}`}>
              <FaArrowLeft className="h-3 w-3" aria-hidden /> All materials
            </Link>
          )}
        </div>
      </div>

      {!matCd && <MaterialList />}

      {/* Quick switch to another material from a report */}
      {matCd && (
        <div className="mb-8 max-w-3xl print:hidden">
          <MaterialSearch onSelect={(code) => navigate(`/material-details/${encodeURIComponent(code)}`, { state: { listSearch } })} />
        </div>
      )}

      {loading && <ReportSkeleton />}

      {error && (
        <Alert
          tone="error"
          action={
            <button type="button" onClick={() => setReload((n) => n + 1)} className={`${btn.base} ${btn.secondary} ${btn.sm}`}>
              <FaRotateRight className="h-3 w-3" aria-hidden /> Try again
            </button>
          }
        >
          {error}
        </Alert>
      )}

      {report && kpis && (
        <article className="space-y-6 print:space-y-4">
          {/* Heading that appears only on paper / PDF */}
          <div className="hidden items-center justify-between gap-4 border-b-2 border-brand-700 pb-3 print:flex">
            <div className="flex items-center gap-3">
              <EdlLogo className="h-10" />
              <div className="leading-tight">
                <div className="text-base font-bold text-ink-900">Material Details Report</div>
                <div className="text-[11px] text-ink-500">{APP_NAME}</div>
              </div>
            </div>
            <div className="text-right text-[11px] leading-snug text-ink-600">
              <div>
                Material <span className="font-semibold text-ink-900">{report.material.matCd}</span>
                {selectedRegion && <> · Division <span className="font-semibold text-ink-900">{selectedRegion}</span></>}
              </div>
              <div>Generated {new Date(report.generatedAt).toLocaleString()}</div>
            </div>
          </div>

          {/* Material summary */}
          <section aria-label="Material" className="print:break-inside-avoid overflow-hidden rounded-xl border border-t-[3px] border-ink-200 border-t-brand-600 bg-white shadow-card">
            <div className="flex flex-wrap items-center gap-4 bg-gradient-to-r from-brand-50/80 via-white to-white px-5 py-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                <FaCubes className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-white px-2 py-0.5 font-mono text-sm font-bold text-brand-700 ring-1 ring-brand-200">{report.material.matCd}</span>
                  {report.material.uom && (
                    <span className="rounded-md border border-ink-200 bg-ink-50 px-2 py-0.5 text-xs font-semibold text-ink-600">Unit: {report.material.uom}</span>
                  )}
                </div>
                <h2 className="mt-1 text-lg font-semibold text-ink-900">{report.material.matNm}</h2>
              </div>
              <dl className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
                {report.unitPriceShown && (
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-500">Unit price</dt>
                    <dd className="font-semibold text-ink-900 tabular">{formatLkr(report.material.unitPrice)}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-[11px] font-bold uppercase tracking-wider text-ink-500">As at</dt>
                  <dd className="font-medium text-ink-700">{new Date(report.generatedAt).toLocaleString()}</dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Key figures */}
          <div className={`grid grid-cols-2 gap-4 ${report.unitPriceShown ? "lg:grid-cols-5 print:grid-cols-5" : "lg:grid-cols-4 print:grid-cols-4"} print:gap-3 print:break-inside-avoid`}>
            <Kpi accent="indigo" icon={<FaWarehouse />} label="Total on hand" value={formatQty(kpis.total)} hint={report.material.uom ?? undefined} />
            <Kpi accent="sky" icon={<FaLayerGroup />} label="Divisions with stock" value={`${kpis.divisions}`} hint={`of ${report.regions.length}`} />
            <Kpi accent="emerald" icon={<FaMapLocationDot />} label="Provinces with stock" value={`${kpis.provinces}`} hint={`of ${report.provinces.length}`} />
            <Kpi accent="amber" icon={<FaBuilding />} label="Cost centres with stock" value={`${kpis.costCentres}`} hint={`of ${report.balances.length}`} />
            {report.unitPriceShown && <Kpi accent="rose" icon={<FaCoins />} label="Total value" value={formatLkr(kpis.totalValue)} hint="quantity × unit value" />}
          </div>

          {/* Charts */}
          <div className="grid gap-6 xl:grid-cols-2 print:gap-4">
            <StockChartCard
              accent="indigo"
              title="By division"
              listTitle="Divisions"
              items={regionItems}
              colors={REGION_COLORS}
              uom={report.material.uom}
              emptyText="No division holds this material."
              onSelect={setSelectedRegion}
              selected={selectedRegion}
            />
            <StockChartCard
              accent="emerald"
              title={selectedRegion ? `By province · ${selectedRegion}` : "By province"}
              listTitle={selectedRegion ? `${selectedRegion} provinces` : "Provinces"}
              items={provinceItems}
              colors={PROVINCE_COLORS}
              uom={report.material.uom}
              emptyText={selectedRegion ? `No province in ${selectedRegion} holds this material.` : "No province holds this material."}
            />
          </div>

          <StockBalancesTable
            balances={report.balances}
            uom={report.material.uom}
            region={selectedRegion}
            onClearRegion={() => setSelectedRegion(null)}
            onDownloadCsv={exportCsv}
          />
          {/* Footer that appears only on paper / PDF */}
          <div className="hidden border-t border-ink-200 pt-2 text-[10px] text-ink-500 print:flex print:justify-between">
            <span>{COPYRIGHT}</span>
            <span>Version {APP_VERSION}</span>
          </div>
        </article>
      )}
    </div>
  );
}

function Kpi({ icon, label, value, hint, accent }: { icon: ReactNode; label: string; value: string; hint?: string; accent: Accent }) {
  const a = ACCENTS[accent];
  return (
    <div className={`rounded-xl border border-t-[3px] border-ink-200 ${a.bar} ${a.tint} p-4 shadow-card print:p-3 print:shadow-none`}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-ink-500">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg [&>svg]:h-3.5 [&>svg]:w-3.5 ${a.icon}`} aria-hidden>
          {icon}
        </span>
      </div>
      <div className="mt-2 text-2xl font-bold tracking-tight text-ink-900 tabular">{value}</div>
      {hint && <div className={`text-xs font-medium ${a.text}`}>{hint}</div>}
    </div>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading report">
      <div className="h-20 animate-pulse rounded-xl bg-ink-200/70" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[104px] animate-pulse rounded-xl bg-ink-200/70" />
        ))}
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="h-[330px] animate-pulse rounded-xl bg-ink-200/70" />
        <div className="h-[330px] animate-pulse rounded-xl bg-ink-200/70" />
      </div>
    </div>
  );
}
