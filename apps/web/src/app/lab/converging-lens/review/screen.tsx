"use client";
// This practical's messages, for the mistakes' titles and details, then the shared Review.
import "@pa/i18n/converging-lens-pages";

import { PracticalReviewScreen } from "../../practical-review/screen";
import { watchLens } from "../../practical-review/watch-lens";

export function ReviewPageScreen({ practical }: { practical: string }) {
  return (
    <PracticalReviewScreen experiment="converging-lens" practical={practical} watch={watchLens} />
  );
}
