"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
export type Choice = { value: string; description: string };
/** A single-choice listbox with explanatory options and keyboard navigation. */
export function ChoiceSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
  hint,
}: {
  label: string;
  value: string;
  options: Choice[];
  onChange: (value: string) => void;
  disabled?: boolean;
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  useEffect(() => {
    if (!open) return;
    items.current[selected]?.focus();
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, selected]);
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);
  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  return (
    <div
      className="choice-select"
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        className={`choice-trigger ${open ? "is-open" : ""}`}
        ref={trigger}
        aria-label={`${label}: ${value}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>
          <small>{label}</small>
          <strong>{value}</strong>
        </span>
        <ChevronDown size={17} />
      </button>
      {open && (
        <div className="choice-popover">
          <div className="choice-heading">
            {label}
            {hint && <p>{hint}</p>}
          </div>
          <div role="listbox" id={id} aria-label={label}>
            {options.map((option, i) => (
              <button
                type="button"
                role="option"
                aria-selected={value === option.value}
                aria-label={option.value}
                tabIndex={i === selected ? 0 : -1}
                key={option.value}
                ref={(el) => {
                  items.current[i] = el;
                }}
                className="choice-option"
                onClick={() => {
                  onChange(option.value);
                  close();
                }}
                onKeyDown={(e) => {
                  const movement =
                    e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
                  if (movement) {
                    e.preventDefault();
                    items.current[
                      (i + movement + options.length) % options.length
                    ]?.focus();
                  }
                  if (e.key === "Home" || e.key === "End") {
                    e.preventDefault();
                    items.current[
                      e.key === "Home" ? 0 : options.length - 1
                    ]?.focus();
                  }
                  if (e.key === "Escape") {
                    e.preventDefault();
                    e.stopPropagation();
                    close();
                  }
                  if (e.key.length === 1 && e.key !== " ") {
                    const found = options.findIndex(
                      (o, j) =>
                        j > i &&
                        o.value.toLowerCase().startsWith(e.key.toLowerCase()),
                    );
                    const first = options.findIndex((o) =>
                      o.value.toLowerCase().startsWith(e.key.toLowerCase()),
                    );
                    items.current[found >= 0 ? found : first]?.focus();
                  }
                }}
              >
                <span>
                  <strong>{option.value}</strong>
                  <small>{option.description}</small>
                </span>
                {value === option.value && <Check size={17} />}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
