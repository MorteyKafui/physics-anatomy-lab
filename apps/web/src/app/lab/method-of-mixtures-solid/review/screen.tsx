"use client";
// This practical's messages, for the mistakes' titles and details, then the shared Review.
import "@pa/i18n/method-of-mixtures-pages";

import { PracticalReviewScreen } from "../../practical-review/screen";

export function ReviewPageScreen({ practical }: { practical: string }) {
  return <PracticalReviewScreen experiment="method-of-mixtures-solid" practical={practical} />;
}
