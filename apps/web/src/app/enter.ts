import type { KeyboardEvent } from "react";

/**
 * Whether Enter was pressed to finish, and not to accept a word an input method is still offering, as
 * keyboards for many languages do. Safari has stopped saying so by the time it sends the key, but still
 * gives it the number 229 (Modern Web Guidance, "IME-safe enter-to-submit").
 */
export const finishing = (e: KeyboardEvent) =>
  e.key === "Enter" && !e.nativeEvent.isComposing && e.keyCode !== 229;
