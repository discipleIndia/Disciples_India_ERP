import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

export const OTHER_VALUE = '__OTHER__';

/**
 * Searchable single-select (combobox). Used for the long College list.
 * - Type to filter, click / Enter to choose.
 * - Always offers an "Others (not in list)" entry at the bottom (value = OTHER_VALUE).
 */
export function SearchableSelect({ value, onChange, options, placeholder = 'Search and select…', otherLabel = 'Others (not in list)', hasError, id }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const wrapRef = useRef(null);
  const listRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? options.filter((o) => o.toLowerCase().includes(q)) : options;
    return list.slice(0, 60);
  }, [options, query]);

  const items = useMemo(() => [...filtered.map((o) => ({ value: o, label: o })), { value: OTHER_VALUE, label: otherLabel }], [filtered, otherLabel]);

  useEffect(() => {
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, []);

  useEffect(() => setActive(0), [query]);

  useEffect(() => {
    if (open && listRef.current) {
      const el = listRef.current.querySelector(`[data-idx="${active}"]`);
      el?.scrollIntoView({ block: 'nearest' });
    }
  }, [active, open]);

  const choose = (v) => {
    onChange(v);
    setOpen(false);
    setQuery('');
  };

  const display = value === OTHER_VALUE ? otherLabel : value || '';

  const onKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true);
      e.preventDefault();
      return;
    }
    if (e.key === 'ArrowDown') {
      setActive((a) => Math.min(a + 1, items.length - 1));
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      setActive((a) => Math.max(a - 1, 0));
      e.preventDefault();
    } else if (e.key === 'Enter') {
      if (items[active]) choose(items[active].value);
      e.preventDefault();
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <div
        className={`flex w-full items-center gap-2 rounded-lg border bg-white px-3 py-2 text-sm ${
          hasError ? 'border-rose-400 bg-rose-50/30' : 'border-slate-300 focus-within:border-navy-500'
        }`}
      >
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          autoComplete="off"
          value={open ? query : display}
          placeholder={display || placeholder}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          className="w-full min-w-0 bg-transparent outline-none placeholder:text-slate-400"
        />
        <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
      </div>
      {open && (
        <ul
          ref={listRef}
          role="listbox"
          className="absolute z-30 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-200 bg-white py-1 text-sm shadow-lg"
        >
          {filtered.length === 0 && query && <li className="px-3 py-2 text-xs text-slate-500">No match — choose “{otherLabel}” and type your college name.</li>}
          {items.map((it, idx) => (
            <li
              key={it.value}
              data-idx={idx}
              role="option"
              aria-selected={value === it.value}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(it.value);
              }}
              onMouseEnter={() => setActive(idx)}
              className={`cursor-pointer px-3 py-2 ${idx === active ? 'bg-navy-50' : ''} ${
                it.value === OTHER_VALUE ? 'border-t border-slate-100 font-semibold text-accent-600' : 'text-slate-800'
              }`}
            >
              {it.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
