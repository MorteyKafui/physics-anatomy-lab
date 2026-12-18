"use client";
// This practical's messages, for the mistakes' titles and details, then the shared Review.
import "@pa/i18n/ohms-law-pages";

import { PracticalReviewScreen } from "../../practical-review/screen";
import { watchOhmsLaw } from "../../practical-review/watch-ohms-law";

export function ReviewPageScreen({ practical }: { practical: string }) {
  return <PracticalReviewScreen experiment="ohms-law" practical={practical} watch={watchOhmsLaw} />;
}
