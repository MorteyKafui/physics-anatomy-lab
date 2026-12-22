"use client";
// Which experiment a panel is loading in, so its loader is that experiment's own apparatus.
import { createContext } from "react";

export const LoaderOf = createContext<string | undefined>(undefined);
