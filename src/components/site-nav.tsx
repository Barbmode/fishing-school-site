"use client";

import { usePathname } from "next/navigation";
import { useId, useRef, useState, type ReactNode } from "react";

type SiteNavProps = {
  /** The school name, linking home. Always shown. */
  brand: ReactNode;
  /** The list of pages. On a phone it sits behind the Menu button. */
  children: ReactNode;
};

/**
 * The main navigation. On a phone a labelled Menu button opens and closes the
 * list of pages; on desktop the list is always shown across the top.
 */
export function SiteNav({ brand, children }: SiteNavProps) {
  // The header stays on screen from page to page, so the menu remembers which
  // page it was opened on and counts as closed on any other, however the
  // visitor got there (a link, or the browser's back and forward buttons).
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;

  const button = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const listId = useId();

  function close() {
    // Focus would be lost with the list it was in, so hand it to the button.
    const focusWasInList = list.current?.contains(document.activeElement);
    setOpenOn(null);
    if (focusWasInList) button.current?.focus();
  }

  return (
    <nav
      aria-label="Main"
      className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-snug px-gutter py-snug desktop:gap-x-gutter desktop:py-stack"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          close();
          button.current?.focus();
        }
      }}
    >
      {brand}
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpenOn(open ? null : pathname)}
        className="min-h-touch rounded-button border-2 border-ink px-stack font-bold desktop:hidden"
      >
        Menu
      </button>
      <div
        ref={list}
        id={listId}
        className={`${open ? "block" : "hidden"} basis-full max-desktop:pb-snug desktop:block desktop:basis-auto`}
        onClick={(event) => {
          // Choosing a page closes the menu, even the page already showing.
          // Opening a link in a new tab or window leaves it open.
          const choseLink =
            event.target instanceof Element && event.target.closest("a");
          const opensElsewhere =
            event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
          if (open && choseLink && !opensElsewhere) close();
        }}
      >
        {children}
      </div>
    </nav>
  );
}
