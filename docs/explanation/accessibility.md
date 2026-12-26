# Accessibility and translation: where the site stands

Checked on 26 December 2026, on a production build in Chrome.

## Accessibility

The aim is WCAG 2.2 AA. The audit covered 270 screens: every page, every simulation, and for all six
experiments every step of the lab with a finished attempt in it, its report, notebook, review, Fix the
experiment, model check, print sheets and exam, each at desktop and phone size.

**No serious or critical issue was found.** These smaller ones were, and are fixed:

| Found                                                                                                 | Fixed by                                         |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| The lab had no main landmark, so a screen reader could not jump to it, and a phone notice was in none | The lab's bar, bench and guide are its main part |
| The circuit bench's box of parts was outside every landmark                                           | It is a named region                             |
| A missing page showed the framework's bare error, with no way on                                      | Our own page, with links to the two areas        |
| On a screen 320 px wide, one simulation's reading ran 4 px off the page                               | It wraps                                         |

`e2e/tests/accessibility.spec.ts` now fails on an issue of any level, on every public page and simulation, and
on each lab step and page of two experiments. It also opens every public page and simulation at 320 px, which is
what 400% zoom gives. The other tests cover the keyboard (`keyboard.spec.ts`), reduced motion, and each new
screen.

**A tool finds only part of what matters.** These still need people:

- [ ] Someone who uses a screen reader does one experiment and one simulation with it: NVDA on Windows, TalkBack
      on Android.
- [ ] Someone does an experiment with the keyboard alone, and says where it was slow.
- [ ] The accessibility statement, with a contact address, reviewed by UEW with the other legal pages.

## Translation

Every word on a screen comes from `packages/i18n`, and a test fails if one is written into the code
(`apps/web/test/words-in-message-files.test.ts`). The last ones that were, the word "Close" in three places,
have moved. The coach speaks the same messages.

What is left before a second language can be added:

- **A way to choose it.** `t` reads one set of messages, and the page says `en-GB`. Both need the visitor's
  choice.
- **Dates, order and speech** ask for `en-GB` by name in about a dozen places. They should ask for the chosen
  language.
- **One and many.** English has two forms, as separate messages ending in `.one`. Twi, Ga and Ewe need their own
  checked by a speaker.
- **The Terms and Privacy pages** are whole documents, and each needs its own translation.
- **Room for longer words** in the lab's bar and buttons, and a voice: few devices have one for these languages.
