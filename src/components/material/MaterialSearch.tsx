import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { FaMagnifyingGlass, FaXmark } from "react-icons/fa6";
import { ApiError } from "../../api/client";
import { listMaterials, type MaterialSummary } from "../../api/materials";
import { Spinner } from "../ui";

interface Props {
  onSelect: (matCd: string) => void;
  autoFocus?: boolean;
}

const VALID = /^[A-Za-z0-9 ._/,()&+-]*$/;

/**
 * Find a material by code or name (combobox). Searches after typing pauses (at least 2 characters).
 * Keyboard: arrow keys move through results, Enter opens one, Escape closes the list.
 */
export default function MaterialSearch({ onSelect, autoFocus }: Props) {
  const [text, setText] = useState("");
  const [results, setResults] = useState<MaterialSummary[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [total, setTotal] = useState(0);
  const [highlight, setHighlight] = useState(0);
  const listId = useId();
  const boxRef = useRef<HTMLDivElement>(null);

  const q = text.trim();
  const invalidChars = !VALID.test(q);

  useEffect(() => {
    if (q.length < 2 || invalidChars) {
      setResults(null);
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    const t = window.setTimeout(async () => {
      setError(null);
      try {
        const found = await listMaterials(q, 0, 10, controller.signal);
        setResults(found.items);
        setTotal(found.total);
        setHighlight(0);
        setOpen(true);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        setError(e instanceof ApiError ? e.message : "Search failed. Try again.");
        setResults(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 300);
    return () => {
      window.clearTimeout(t);
      controller.abort();
    };
  }, [q, invalidChars]);

  // Close the list when clicking elsewhere
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  function choose(m: MaterialSummary) {
    onSelect(m.matCd);
    setText("");
    setResults(null);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!results || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setHighlight((h) => Math.min(h + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter" && open) {
      e.preventDefault();
      choose(results[highlight]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showList = open && results !== null && !invalidChars && q.length >= 2;
  const help = invalidChars
    ? "Use letters, numbers, spaces and . _ / , ( ) & + - only."
    : error
      ? error
      : results
        ? `${total > results.length ? `First ${results.length} of ${total.toLocaleString()} matches` : `${total} match${total === 1 ? "" : "es"}`} for “${q}”`
        : "Type at least 2 characters of a material code or name.";

  return (
    <div ref={boxRef} className="relative">
      <label htmlFor="material-search" className="sr-only">
        Material code or name
      </label>
      <div className="relative">
        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-ink-400">
          <FaMagnifyingGlass className="h-4 w-4" aria-hidden />
        </span>
        <input
          id="material-search"
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={showList && results?.length ? `${listId}-${highlight}` : undefined}
          aria-describedby="material-search-help"
          autoComplete="off"
          spellCheck={false}
          maxLength={40}
          autoFocus={autoFocus}
          placeholder="Material code or name, e.g. D0210"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
          }}
          onFocus={() => results && setOpen(true)}
          onKeyDown={onKeyDown}
          className={`block w-full rounded-xl border bg-white py-3.5 pl-11 pr-11 text-[15px] text-ink-900 shadow-card placeholder:text-ink-400 transition-colors focus:outline-none focus:ring-4 ${
            invalidChars ? "border-red-400 focus:ring-red-500/10" : "border-ink-300 focus:border-brand-700 focus:ring-brand-700/10"
          }`}
        />
        <span className="absolute inset-y-0 right-0 flex items-center pr-3">
          {loading ? (
            <Spinner className="h-4 w-4 text-brand-700" />
          ) : text ? (
            <button
              type="button"
              onClick={() => {
                setText("");
                setResults(null);
              }}
              aria-label="Clear search"
              className="flex h-7 w-7 items-center justify-center rounded-md text-ink-400 hover:bg-ink-100 hover:text-ink-700"
            >
              <FaXmark className="h-3.5 w-3.5" aria-hidden />
            </button>
          ) : null}
        </span>
      </div>
      <p id="material-search-help" className={`mt-2 text-xs ${invalidChars || error ? "text-red-700" : "text-ink-500"}`} aria-live="polite">
        {help}
      </p>

      {showList && (
        <div className="absolute left-0 right-0 top-[54px] z-20 overflow-hidden rounded-xl border border-ink-200 bg-white shadow-[0_16px_40px_-12px_rgb(16_24_40/0.25)]">
          {results.length === 0 ? (
            <p className="px-4 py-5 text-sm text-ink-600">
              No material matches <span className="font-semibold text-ink-800">“{q}”</span>. Check the code, or try part of the name.
            </p>
          ) : (
            <ul id={listId} role="listbox" aria-label="Materials" className="max-h-80 overflow-y-auto py-1">
              {results.map((m, i) => (
                <li
                  key={m.matCd}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === highlight}
                  onMouseEnter={() => setHighlight(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(m)}
                  className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 text-sm ${i === highlight ? "bg-brand-50" : ""}`}
                >
                  <span className="shrink-0 rounded-md bg-ink-100 px-2 py-1 font-mono text-xs font-semibold text-ink-800">{m.matCd}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-700">{m.matNm}</span>
                  {m.uom && <span className="shrink-0 text-xs text-ink-400">{m.uom}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
