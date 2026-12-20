"use client";

import type { ReactNode } from "react";
import { List } from "@phosphor-icons/react";
import { CopyText } from "./edition";

export function MobileMenu({ exploring, children }: { exploring: boolean; children: ReactNode }) {
  return (
    <>
      <button type="button" popoverTarget="navigation" className="grid size-11 place-items-center rounded-lg hover:bg-sage sm:hidden">
        <List size={18} aria-hidden="true" /><span className="sr-only"><CopyText en="Menu" de="Menü" /></span>
      </button>
      <div
        id="navigation"
        popover="auto"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest("a")) event.currentTarget.hidePopover();
        }}
        className={`mobile-menu-panel fixed right-4 left-auto m-0 rounded-xl border hairline bg-white px-5 py-2 text-ink shadow-md sm:hidden ${exploring ? "top-14" : "top-16"}`}
      >
        {children}
      </div>
    </>
  );
}
