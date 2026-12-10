"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * A yes/no remembered in this browser only (nothing is sent anywhere): that a student has done or
 * skipped a practical's skill drill, so a second run or a new attempt does not ask again.
 * Undefined until the browser has been asked.
 */
export function useDeviceFlag(key: string): [set: boolean | undefined, mark: () => void] {
  const read = () => {
    try {
      return window.localStorage.getItem(key) === "1";
    } catch {
      return true;
    }
  };
  const value = useSyncExternalStore(subscribe, read, () => undefined);
  const mark = useCallback(() => {
    try {
      window.localStorage.setItem(key, "1");
    } catch {
      // Private mode: asked again next time.
    }
    for (const l of listeners) l();
  }, [key]);
  return [value, mark];
}

const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
