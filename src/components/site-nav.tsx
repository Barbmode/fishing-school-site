"use client";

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
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const listId = useId();

  return (
    <nav
      aria-label="Main"
      className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-x-gutter px-gutter py-snug"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          button.current?.focus();
        }
      }}
      onClick={(event) => {
        // The header stays on screen between pages, so close the menu once a page is chosen.
        if (event.target instanceof Element && event.target.closest("a")) {
          setOpen(false);
        }
      }}
    >
      {brand}
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className="min-h-touch rounded-button border border-ink px-stack font-bold desktop:hidden"
      >
        Menu
      </button>
      <div
        id={listId}
        className={`${open ? "block" : "hidden"} basis-full pb-snug desktop:block desktop:basis-auto desktop:pb-snug`}
      >
        {children}
      </div>
    </nav>
  );
}
