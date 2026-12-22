"use client";
// What the lab frame gives an experiment's bench view. Kept apart from the parts themselves, which
// load after the bench, so the bench view reads them without downloading them.
import { createContext, type ReactNode } from "react";

/** Laid over the view, not zoomed with it: the pins of the right and wrong labels. */
export const BenchOverlay = createContext<ReactNode>(undefined);

/** The bench's own tools (pause, reset, labels, magnifier), docked with the zoom (LabRoom board). */
export const BenchTools = createContext<ReactNode>(undefined);
