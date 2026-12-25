/**
 * What search engines, link previews and AI agents are told about each page: titles and
 * descriptions a visitor sees in a result, not on the page (ADR 0072). Registered by importing
 * "@pa/i18n/seo", on the server only. Never says how many experiments or simulations there are.
 */
export const enGBSeo = {
  "seo.site.alt": "Physics Anatomy: physics from first principles.",
  "seo.home.title": "Physics Anatomy: virtual physics experiments and simulations",
  "seo.home.description":
    "A free virtual physics lab for WASSCE and university students. Build real experiments, take your own readings, get coached, and play with simulations. No sign-up.",
  "seo.experiments.title": "Virtual physics experiments",
  "seo.experiments.description":
    "Free virtual physics experiments for WASSCE and university students. Set up the apparatus, take your own readings, plot the graph and get coached. No sign-up.",
  "seo.experiment.title": "{name} · Virtual experiment",
  "seo.simulations.title": "Physics simulations",
  "seo.simulations.description":
    "Free interactive physics simulations of waves, light, electricity, heat and mechanics. Change one thing on real-looking apparatus and see what the physics does.",
  "seo.simulation.title": "{name} · Physics simulation",
  "seo.exam.title": "WASSCE physics practical exam mode",
  "seo.partners.description":
    "Organisations that support Physics Anatomy, a free virtual physics lab, are listed here, with the rules we keep about partners and sponsors.",
  "seo.contribute.description":
    "How to help build Physics Anatomy, a free virtual physics lab: report a problem, suggest an experiment or review the physics.",
  "seo.donate.description":
    "Physics Anatomy is free for every student and every school. Read how gifts to the project will work.",
  "seo.terms.title": "Terms of Use (draft)",
  "seo.terms.description": "The draft terms for using Physics Anatomy, a free virtual physics lab.",
  "seo.privacy.title": "Privacy Policy (draft)",
  "seo.privacy.description":
    "How Physics Anatomy treats your privacy: there are no accounts, and your work stays on your device.",
  "seo.llms.about":
    "Every reading comes from a tested physics model. The site is free, has no accounts, and works offline once opened. The pages below describe each experiment and simulation in plain HTML.",
  "seo.llms.more": "About the project",
} as const;
