import { hasMessage, t, type MessageKey } from "@pa/i18n";

type Params = Record<string, string | number>;

/** The message for a key put together at run time, which the key's type cannot check. */
export const msg = (key: string, params?: Params) => t(key as MessageKey, params);

/** The same, or the key itself where there is no such message. */
export const msgOrKey = (key: string, params?: Params) =>
  hasMessage(key) ? msg(key, params) : key;
