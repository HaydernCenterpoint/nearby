"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CaretDown, Check } from "@phosphor-icons/react";

export type SelectOption = {
  value: string;
  label: string;
  detail?: string;
};

type Props = {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  icon?: ReactNode;
  disabled?: boolean;
  align?: "left" | "right" | "end-sm";
  direction?: "down" | "up";
  fullWidth?: boolean;
  className?: string;
  buttonClassName?: string;
  menuClassName?: string;
  id?: string;
};

export function AnimatedSelect({
  value,
  options,
  onChange,
  ariaLabel,
  icon,
  disabled = false,
  align = "left",
  direction = "down",
  fullWidth = false,
  className = "",
  buttonClassName = "",
  menuClassName = "",
  id,
}: Props) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const generatedId = useId();
  const listId = `select-list-${generatedId}`;
  const selectedIndex = Math.max(0, options.findIndex((item) => item.value === value));
  const selected = options[selectedIndex];

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function openMenu() {
    if (disabled) return;
    setActiveIndex(selectedIndex);
    setOpen(true);
  }

  function pick(nextValue: string) {
    onChange(nextValue);
    setOpen(false);
    trigger.current?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement | HTMLDivElement>) {
    if (disabled) return;
    if (event.key === "Escape" && open) {
      event.preventDefault();
      setOpen(false);
      trigger.current?.focus();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!open) { openMenu(); return; }
      setActiveIndex((i) => (i + 1) % options.length);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) { openMenu(); return; }
      setActiveIndex((i) => (i - 1 + options.length) % options.length);
      return;
    }
    if (event.key === "Home" && open) {
      event.preventDefault();
      setActiveIndex(0);
      return;
    }
    if (event.key === "End" && open) {
      event.preventDefault();
      setActiveIndex(options.length - 1);
      return;
    }
    if ((event.key === "Enter" || event.key === " ") && open) {
      event.preventDefault();
      const chosen = options[activeIndex];
      if (chosen) pick(chosen.value);
    }
  }

  return (
    <div
      ref={root}
      className={`relative ${fullWidth ? "w-full" : "inline-block"} ${className}`}
      onKeyDown={onKeyDown}
    >
      <button
        ref={trigger}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => (open ? setOpen(false) : openMenu())}
        className={`animated-select-trigger ${fullWidth ? "w-full" : ""} ${buttonClassName}`}
      >
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="min-w-0 flex-1 truncate text-left">{selected?.label ?? value}</span>
        <CaretDown
          size={15}
          weight="bold"
          aria-hidden="true"
          className={`animated-select-caret shrink-0 ${open ? "is-open" : ""}`}
        />
      </button>

      <div
        id={listId}
        role="listbox"
        aria-label={ariaLabel}
        data-open={open}
        aria-hidden={!open}
        className={`animated-select-menu ${align === "right" ? "right-0" : align === "end-sm" ? "left-0 sm:left-auto sm:right-0" : "left-0"} ${direction === "up" ? "is-up" : "is-down"} ${menuClassName}`}
      >
        {options.map((option, index) => {
          const isSelected = option.value === value;
          const isActive = index === activeIndex;
          return (
            <button
              key={option.value}
              type="button"
              role="option"
              tabIndex={open ? 0 : -1}
              aria-selected={isSelected}
              data-active={isActive}
              style={{ "--opt-i": index } as React.CSSProperties}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => pick(option.value)}
              className="animated-select-option"
            >
              <span className="min-w-0 flex-1 text-left">
                <span className="block truncate">{option.label}</span>
                {option.detail && <span className="block truncate text-xs font-normal text-muted">{option.detail}</span>}
              </span>
              {isSelected && <Check size={15} weight="bold" aria-hidden="true" className="animated-select-check shrink-0 text-moss" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

