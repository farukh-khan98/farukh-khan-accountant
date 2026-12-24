"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

interface SelectFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  searchable?: boolean;
  id?: string;
  className?: string;
}

/** Custom listbox dropdown matching ContactForm's ServiceSelect component. */
export default function SelectField({
  label,
  value,
  onChange,
  options,
  placeholder = "Select an option",
  searchable = false,
  id: providedId,
  className,
}: SelectFieldProps) {
  const autoId = useId();
  const id = providedId ?? autoId;
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [search, setSearch] = useState("");

  const filtered = searchable && search.trim()
    ? options.filter((o) => o.label.toLowerCase().includes(search.toLowerCase()) || (o.hint ?? "").toLowerCase().includes(search.toLowerCase()))
    : options;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const selectedOption = options.find((o) => o.value === value);

  const openList = () => {
    const idx = Math.max(0, options.findIndex((o) => o.value === value));
    setActive(idx);
    setSearch("");
    setOpen(true);
  };

  const choose = (opt: SelectOption) => {
    onChange(opt.value);
    setOpen(false);
    setSearch("");
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((a) => (filtered.length ? (a + 1) % filtered.length : 0));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => (filtered.length ? (a - 1 + filtered.length) % filtered.length : 0));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(Math.max(0, filtered.length - 1));
        break;
      case "Enter":
        e.preventDefault();
        if (filtered[active]) choose(filtered[active]);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <div ref={root} className={cn("relative flex min-w-0 flex-col gap-2", className)}>
      <label htmlFor={id} className="text-[16px] leading-6 font-medium text-ink-black">
        {label}
      </label>
      <button
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && filtered[active] ? `${listId}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={cn(
          "flex min-h-[55px] w-full items-center justify-between gap-2 rounded-2xl border bg-white px-4 py-2 text-left text-[15px] leading-[22px] text-ink-black outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20",
          open ? "border-brand ring-2 ring-brand/20" : "border-[#e6e6e6]",
        )}
      >
        <span className="truncate">{selectedOption ? selectedOption.label : placeholder}</span>
        <ChevronDownIcon className={cn("size-5 shrink-0 transition-transform duration-200", open && "rotate-180")} />
      </button>

      {open ? (
        <div className="absolute top-[calc(100%+8px)] left-0 z-30 w-full rounded-2xl border border-[#e6e6e6] bg-white p-3 shadow-[0_16px_40px_-12px_rgb(15_23_42/0.18)]">
          {searchable ? (
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setActive(0);
              }}
              onKeyDown={onKeyDown}
              placeholder="Search..."
              aria-label={`Search ${label}`}
              autoFocus
              className="mb-2 h-11 w-full rounded-xl border border-[#e6e6e6] px-3 text-[14px] text-ink-black outline-none focus:border-brand"
            />
          ) : null}
          <ul id={listId} role="listbox" className="flex max-h-[min(320px,50vh)] flex-col gap-1.5 overflow-y-auto">
            {filtered.length === 0 ? (
              <li className="px-3 py-2 text-sm text-muted">No matching options.</li>
            ) : (
              filtered.map((o, i) => (
                <li
                  key={o.value}
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={o.value === value}
                  onMouseMove={() => active !== i && setActive(i)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(o)}
                  className={cn(
                    "shrink-0 cursor-pointer rounded-lg px-3 py-2.5 text-[14px] leading-[21px] text-[#111] transition-colors",
                    i === active ? "bg-[#e7eeff]" : "hover:bg-[#f5f7ff]",
                    o.value === value && "font-semibold text-brand",
                  )}
                >
                  <div>{o.label}</div>
                  {o.hint ? <div className="text-xs text-muted">{o.hint}</div> : null}
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
