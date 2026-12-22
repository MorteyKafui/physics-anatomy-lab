"use client";
// A place in the guide that the step's desk (the graph, the table) fills. The paper is on the stage
// and what is said about it is in the guide, but both are one piece of work with one state, so the
// desk draws its half of the guide from where it is. The frame holds the place (lab-frame.tsx).
import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Place = { at: HTMLElement | null; hold: (el: HTMLElement | null) => void };
export const GuidePlace = createContext<Place>({ at: null, hold: () => undefined });

/** Where in a step's guide its desk writes. */
export function GuideSlot() {
  const { hold } = useContext(GuidePlace);
  return <div ref={hold} data-guide-slot className="flex flex-col gap-3.5 empty:hidden" />;
}

/** What a desk writes in the guide. */
export function InGuide({ children }: { children: ReactNode }) {
  const { at } = useContext(GuidePlace);
  return at ? createPortal(children, at) : null;
}
