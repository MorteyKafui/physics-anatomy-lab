/**
 * The one order the site lists things in: topics from A to Z, and what is in each from A to Z, so a
 * visitor can find a name in a list that grows. The menus, the footer, the pages by topic, the shelves
 * and the exams all take it from here. Under topic headings it is `inOrder`; a list without them goes by
 * name alone, `byName`, or a visitor would look for a name in the wrong place.
 */
import { t, type MessageKey } from "@pa/i18n";
import "@pa/i18n/catalogue";
import { topicHue, type Topic } from "@pa/ui";

/** "The method of mixtures" is found under M. */
const plain = (name: string) => name.replace(/^the /i, "");
export const byName = (a: string, b: string) => plain(a).localeCompare(plain(b), "en-GB");

const nameOf = (topic: Topic) => t(`catalogue.topic.${topic}` as MessageKey);

/** Every topic in the master plan. */
export const TOPICS: readonly Topic[] = (Object.keys(topicHue) as Topic[]).sort((a, b) =>
  byName(nameOf(a), nameOf(b)),
);

/** A list in that order, by each one's topic and then its name. */
export const inOrder = <T extends { readonly topic: Topic }>(
  list: readonly T[],
  name: (item: T) => string,
): T[] =>
  [...list].sort(
    (a, b) => TOPICS.indexOf(a.topic) - TOPICS.indexOf(b.topic) || byName(name(a), name(b)),
  );
