/**
 * What a search finds, the same on the pages and in the lists that switch from one thing to the next.
 */
export interface Found {
  /** Every word it is found by but its topic's name. */
  readonly find: string;
  /** Its topic's name: "Waves and sound". */
  readonly topicName: string;
}

/** The start of the topic's name, or a whole word of it. */
const isTopic = (word: string, name: string) =>
  name.startsWith(word) || name.split(/\s+/).includes(word);

/**
 * Whether it has every word that was typed. Part of a word is enough in its own words, but not in the
 * middle of its topic's name: "magnet" finds the magnets, and "magnetism" the whole topic.
 */
export function finds(typed: string, { find, topicName }: Found): boolean {
  const [own, topic] = [find.toLowerCase(), topicName.toLowerCase()];
  return typed
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => own.includes(word) || isTopic(word, topic));
}
