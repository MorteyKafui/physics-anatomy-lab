"use client";
// What the lab frame lays over a practical's bench view, not zoomed with it: the pins of the
// right and wrong labels (GoodBadLabels board). Kept apart from the labels themselves, which load
// after the bench, so the bench view reads it without downloading them.
import { createContext, type ReactNode } from "react";

export const BenchOverlay = createContext<ReactNode>(undefined);
