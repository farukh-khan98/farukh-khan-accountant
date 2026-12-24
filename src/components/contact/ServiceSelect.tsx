"use client";

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/common/Icons";
import { cn } from "@/components/common/helper";

interface ServiceSelectProps {
  id: string;
  name: string;
  options: string[];
  placeholder: string;
  invalid?: boolean;
  className?: string;
  /** controlled by the form so it can be cleared after sending */
  value: string;
  onChange: (value: string) => void;
}

/**
 * Custom dropdown matching the Figma "What Service Do You Need" component:
 * panel r16 + 1px #e6e6e6 border + 16px padding, items 14/21 Inter Tight with 14px gaps,
 * the active row is 45px tall (12px padding) #e7eeff r5. Gaps between row boxes are always 14px,
 * exactly like the Figma variants.
 * Keyboard: ↑/↓/Home/End to move, Enter/Space to select, Esc to close, type to jump.
 * Submits its value through a hidden input so it works with the form action.
 */
export default function ServiceSelect({ id, name, options, placeholder, invalid, className, value, onChange }: ServiceSelectProps) {
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const openList = () => {
    setActive(Math.max(0, options.indexOf(value)));
    setOpen(true);
  };
  const choose = (i: number) => {
    onChange(options[i]);
    setOpen(false);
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
        setActive((a) => (a + 1) % options.length);
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => (a - 1 + options.length) % options.length);
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(options.length - 1);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (e.key.length === 1) {
          const next = options.findIndex((o, i) => i > active && o.toLowerCase().startsWith(e.key.toLowerCase()));
          const first = options.findIndex((o) => o.toLowerCase().startsWith(e.key.toLowerCase()));
          const target = next >= 0 ? next : first;
          if (target >= 0) setActive(target);
        }
    }
  };

  return (
    <div ref={root} className={cn("relative", className)}>
      <input type="hidden" name={name} value={value} />
      <button
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-required
        aria-expanded={open}
        aria-controls={listId}
        aria-invalid={invalid || undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKeyDown}
        className={cn(
          "flex h-[55px] w-full items-center justify-between rounded-2xl border bg-white px-4 text-left text-[14px] leading-[21px] outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20",
          open ? "border-brand ring-2 ring-brand/20" : "border-[#e6e6e6]",
          value ? "text-ink-black" : "text-ink-black",
        )}
      >
        <span className="truncate">{value || placeholder}</span>
        <ChevronDownIcon className={cn("size-5 shrink-0 transition-transform duration-200", open && "rotate-180")} />
      </button>

      {open ? (
        <ul
          id={listId}
          role="listbox"
          className="absolute top-[calc(100%+8px)] left-0 z-30 flex max-h-[min(380px,60vh)] w-full flex-col gap-[14px] overflow-y-auto rounded-2xl border border-[#e6e6e6] bg-white p-4 shadow-[0_16px_40px_-12px_rgb(15_23_42/0.18)]"
        >
          {options.map((o, i) => (
            <li
              key={o}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={o === value}
              onMouseMove={() => active !== i && setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => choose(i)}
              className={cn(
                "shrink-0 cursor-pointer rounded-[5px] px-3 text-[14px] leading-[21px] text-[#111]",
                i === active ? "bg-[#e7eeff] py-3" : "py-0",
              )}
            >
              {o}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
