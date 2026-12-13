"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { shortLabel } from "@/lib/labels";
import type { MapBundle } from "@/lib/data";

export interface SearchPick {
  map_unit_id: string;
  pcode: string | null;
}

interface Hit extends SearchPick {
  label: string;
  context: string;
}

/**
 * Finds districts and subdistricts instantly (client index), and villages and named hazardous
 * areas from the official lists via /api/v1/search. Results select an area — never a point.
 */
export function SearchBox({ bundle, onPick }: { bundle: MapBundle; onPick: (p: SearchPick) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [remote, setRemote] = useState<Hit[]>([]);
  const listId = useId();

  const index = useMemo(() => {
    const entries: Hit[] = [];
    for (const s of bundle.search) {
      entries.push({ label: shortLabel(s.map_unit_id), context: "district", map_unit_id: s.map_unit_id, pcode: null });
      for (const n of s.names) entries.push({ label: n, context: "district (COD-AB)", map_unit_id: s.map_unit_id, pcode: null });
    }
    for (const s of Object.values(bundle.subdistricts.by_pcode)) {
      entries.push({ label: s.name, context: `subdistrict in ${shortLabel(s.map_unit_id)}`, map_unit_id: s.map_unit_id, pcode: s.pcode });
      for (const n of s.ikmaa_subdistricts) entries.push({ label: n.replace(/ \(.*\)$/, ""), context: `IKMAA subdistrict → ${s.name}`, map_unit_id: s.map_unit_id, pcode: s.pcode });
    }
    return entries;
  }, [bundle]);

  const term = q.trim().toLowerCase();
  const local = useMemo(() => {
    if (term.length < 2) return [];
    const seen = new Set<string>();
    return index
      .filter((e) => e.label.toLowerCase().includes(term))
      .sort((a, b) => Number(!b.label.toLowerCase().startsWith(term)) - Number(!a.label.toLowerCase().startsWith(term)))
      .filter((e) => {
        const k = `${e.label}|${e.pcode ?? e.map_unit_id}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 6);
  }, [term, index]);

  useEffect(() => {
    if (term.length < 3) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/v1/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((j: { data: (SearchPick & { label: string; kind: string; context: string })[] }) =>
          setRemote(j.data.filter((h) => h.kind === "locality" || h.kind === "hazard-name").map((h) => ({ label: h.label, context: h.context, map_unit_id: h.map_unit_id, pcode: h.pcode }))),
        )
        .catch(() => undefined);
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [term]);

  const hits = term.length < 2 ? [] : [...local, ...(term.length >= 3 ? remote : [])].slice(0, 12);

  const pick = (h: Hit) => {
    onPick({ map_unit_id: h.map_unit_id, pcode: h.pcode });
    setQ(h.label);
    setOpen(false);
  };

  return (
    <div className="relative">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Search districts, subdistricts and villages
      </label>
      <input
        id={`${listId}-input`}
        type="search"
        role="combobox"
        aria-expanded={open && hits.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={open && hits[active] ? `${listId}-${active}` : undefined}
        placeholder="Search a district, subdistrict or village"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(0);
          if (e.target.value.trim().length < 3) setRemote([]);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, hits.length - 1));
          else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
          else if (e.key === "Enter" && hits[active]) {
            e.preventDefault();
            pick(hits[active]);
          } else if (e.key === "Escape") setOpen(false);
        }}
        className="w-full rounded-md border border-rule-strong bg-surface px-3 py-2 text-sm placeholder:text-ink-3"
      />
      {open && hits.length > 0 && (
        <ul id={listId} role="listbox" className="absolute z-20 mt-1 max-h-80 w-full overflow-y-auto rounded-md border border-rule bg-surface py-1 text-sm shadow-lg">
          {hits.map((h, i) => (
            <li
              key={`${h.label}-${h.pcode ?? h.map_unit_id}-${i}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(h);
              }}
              className={`cursor-pointer px-3 py-1.5 ${i === active ? "bg-surface-2" : ""}`}
            >
              <span className="font-medium text-ink">{h.label}</span> <span className="block text-xs text-ink-3">{h.context}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
