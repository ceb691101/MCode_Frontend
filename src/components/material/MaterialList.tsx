import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { FaBoxesStacked, FaChevronLeft, FaChevronRight, FaMagnifyingGlass, FaRotateRight, FaXmark } from "react-icons/fa6";
import { ApiError } from "../../api/client";
import { listMaterials, type MaterialPage } from "../../api/materials";
import { Alert, Card, CardHeader, Spinner, btn } from "../ui";

const PAGE_SIZE = 25;
const VALID = /^[A-Za-z0-9 ._/,()&+-]*$/;

/**
 * All materials, a page at a time, sorted by code. Typing in the box filters the list
 * (code starts with / name contains). Search text and page are kept in the URL (?q=&page=),
 * so the browser Back button and the report's "All materials" link return to the same place.
 */
export default function MaterialList() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const q = (params.get("q") ?? "").slice(0, 40);
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);

  const [text, setText] = useState(q);
  const [data, setData] = useState<MaterialPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const invalid = !VALID.test(text);

  // Typing updates the URL after a short pause (back to page 1)
  useEffect(() => {
    if (invalid || text.trim() === q) return;
    const t = window.setTimeout(() => {
      const next = new URLSearchParams();
      if (text.trim()) next.set("q", text.trim());
      setParams(next, { replace: true });
    }, 300);
    return () => window.clearTimeout(t);
  }, [text, q, invalid, setParams]);

  // Keep the box in step when the URL changes (Back button)
  useEffect(() => setText((t) => (t.trim() === q ? t : q)), [q]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    listMaterials(q, page - 1, PAGE_SIZE, controller.signal)
      .then(setData)
      .catch((e) => {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof ApiError ? e.message : "The material list could not be loaded. Check your connection and try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [q, page, reload]);

  const total = data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, total);

  function goTo(p: number) {
    const next = new URLSearchParams(params);
    if (p <= 1) next.delete("page");
    else next.set("page", String(p));
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function open(matCd: string) {
    navigate(`/material-details/${encodeURIComponent(matCd)}`, { state: { listSearch: location.search } });
  }

  return (
    <Card label="Materials" accent="brand">
      <CardHeader
        accent="brand"
        icon={<FaBoxesStacked className="h-4 w-4" aria-hidden />}
        title="Materials"
        subtitle={
          data ? (
            <span className="tabular">
              {total.toLocaleString()} material{total === 1 ? "" : "s"}
              {q && (
                <>
                  {" "}
                  matching <span className="font-semibold text-ink-700">“{q}”</span>
                </>
              )}
            </span>
          ) : (
            "Loading…"
          )
        }
      />

      {/* Filter */}
      <div className="border-b border-ink-200 bg-ink-50/60 px-5 py-4">
        <label htmlFor="material-filter" className="sr-only">
          Filter materials by code or name
        </label>
        <div className="relative max-w-xl">
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-400">
            <FaMagnifyingGlass className="h-3.5 w-3.5" aria-hidden />
          </span>
          <input
            ref={inputRef}
            id="material-filter"
            type="text"
            autoComplete="off"
            spellCheck={false}
            maxLength={40}
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Filter by material code or name, e.g. D0210 or conductor"
            aria-invalid={invalid || undefined}
            aria-describedby="material-filter-help"
            className={`block w-full rounded-xl border bg-white py-2.5 pl-10 pr-10 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none focus:ring-4 ${
              invalid ? "border-red-400 focus:ring-red-500/10" : "border-ink-300 focus:border-brand-700 focus:ring-brand-700/10"
            }`}
          />
          <span className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {loading && data ? (
              <Spinner className="h-4 w-4 text-brand-700" />
            ) : text ? (
              <button
                type="button"
                onClick={() => {
                  setText("");
                  inputRef.current?.focus();
                }}
                aria-label="Clear filter"
                className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-ink-100 hover:text-ink-700"
              >
                <FaXmark className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : null}
          </span>
        </div>
        <p id="material-filter-help" className={`mt-1.5 text-xs ${invalid ? "text-red-700" : "text-ink-500"}`}>
          {invalid ? "Use letters, numbers, spaces and . _ / , ( ) & + - only." : "Codes that start with the text, and names that contain it."}
        </p>
      </div>

      {error ? (
        <div className="p-5">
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
        </div>
      ) : (
        <div className={`overflow-x-auto transition-opacity ${loading && data ? "opacity-60" : ""}`} aria-busy={loading}>
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-ink-50 shadow-[inset_0_-1px_0_var(--color-ink-200)]">
              <tr>
                <th scope="col" className="w-40 px-5 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-ink-500">Code</th>
                <th scope="col" className="px-5 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-ink-500">Material name</th>
                <th scope="col" className="w-24 px-5 py-2.5 text-left text-[11px] font-bold uppercase tracking-wider text-ink-500">Unit</th>
                <th scope="col" className="w-12 px-5 py-2.5">
                  <span className="sr-only">Open</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {!data && loading ? (
                Array.from({ length: 8 }, (_, i) => (
                  <tr key={i}>
                    <td className="px-5 py-3.5"><div className="h-4 w-24 animate-pulse rounded bg-ink-200/70" /></td>
                    <td className="px-5 py-3.5"><div className="h-4 w-3/5 animate-pulse rounded bg-ink-200/70" /></td>
                    <td className="px-5 py-3.5"><div className="h-4 w-10 animate-pulse rounded bg-ink-200/70" /></td>
                    <td />
                  </tr>
                ))
              ) : data && data.items.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-5 py-14 text-center">
                    <p className="text-sm font-semibold text-ink-800">{q ? `No material matches “${q}”` : "No materials found"}</p>
                    {q && <p className="mt-1 text-sm text-ink-500">Check the code, or try part of the name.</p>}
                    {q && (
                      <button type="button" onClick={() => setText("")} className={`${btn.base} ${btn.secondary} ${btn.sm} mt-4`}>
                        Show all materials
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                data?.items.map((m) => (
                  <tr key={m.matCd} onClick={() => open(m.matCd)} className="group cursor-pointer transition-colors hover:bg-brand-50/50">
                    <td className="whitespace-nowrap px-5 py-3">
                      <Link
                        to={`/material-details/${encodeURIComponent(m.matCd)}`}
                        state={{ listSearch: location.search }}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded-md bg-ink-100 px-2 py-1 font-mono text-xs font-semibold text-ink-800 group-hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-700/40"
                      >
                        {m.matCd}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-ink-800">
                      <Highlight text={m.matNm} term={q} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-ink-500">{m.uom ?? "-"}</td>
                    <td className="px-5 py-3 text-right text-ink-300 group-hover:text-brand-700">
                      <FaChevronRight className="ml-auto h-3 w-3" aria-hidden />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {data && total > 0 && !error && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-200 bg-ink-50 px-5 py-3 text-xs text-ink-600">
          <span className="tabular">
            Showing <span className="font-semibold text-ink-800">{from.toLocaleString()}–{to.toLocaleString()}</span> of{" "}
            <span className="font-semibold text-ink-800">{total.toLocaleString()}</span>
          </span>
          <nav aria-label="Pages" className="flex items-center gap-1">
            <button type="button" onClick={() => goTo(page - 1)} disabled={page <= 1 || loading} className={`${btn.base} ${btn.secondary} ${btn.sm}`}>
              <FaChevronLeft className="h-2.5 w-2.5" aria-hidden /> Previous
            </button>
            {pageNumbers(page, pages).map((p, i) =>
              p === null ? (
                <span key={`gap-${i}`} className="px-1 text-ink-400">
                  …
                </span>
              ) : (
                <button
                  key={p}
                  type="button"
                  onClick={() => goTo(p)}
                  disabled={loading}
                  aria-current={p === page ? "page" : undefined}
                  className={`hidden h-8 min-w-8 rounded-lg px-2 font-semibold tabular sm:inline-block ${
                    p === page ? "bg-brand-700 text-white" : "text-ink-600 hover:bg-white hover:text-ink-900"
                  }`}
                >
                  {p}
                </button>
              ),
            )}
            <button type="button" onClick={() => goTo(page + 1)} disabled={page >= pages || loading} className={`${btn.base} ${btn.secondary} ${btn.sm}`}>
              Next <FaChevronRight className="h-2.5 w-2.5" aria-hidden />
            </button>
          </nav>
        </div>
      )}
    </Card>
  );
}

/** 1 … 4 5 [6] 7 8 … 40 */
function pageNumbers(current: number, last: number): (number | null)[] {
  const wanted = new Set([1, last, current - 2, current - 1, current, current + 1, current + 2]);
  const list = [...wanted].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
  const out: (number | null)[] = [];
  list.forEach((p, i) => {
    if (i > 0 && p - list[i - 1] > 1) out.push(null);
    out.push(p);
  });
  return out;
}

/** Marks the matched part of the name. */
function Highlight({ text, term }: { text: string; term: string }) {
  const t = term.trim();
  const at = t ? text.toUpperCase().indexOf(t.toUpperCase()) : -1;
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded bg-amber-100 px-0.5 text-ink-900">{text.slice(at, at + t.length)}</mark>
      {text.slice(at + t.length)}
    </>
  );
}
