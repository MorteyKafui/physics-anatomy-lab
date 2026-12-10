"use client";

import { setFigureColour, storedFigureColour } from "@pa/ui/materials";
import { useEffect } from "react";

/**
 * Brings back the line drawing on every page for a visitor who chose it in a lab or a simulation
 * (the choice is kept on this device). Real colour is the default and needs nothing.
 */
export function FigureColour() {
  useEffect(() => {
    if (storedFigureColour() === "line") setFigureColour("line");
  }, []);
  return null;
}
