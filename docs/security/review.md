# Security review of the site

- Date: 26 December 2026. Reviewed by Claude, from the code and a production build run on this computer.
- Scope: the web app as it is since ADR 0050. No accounts, database, API or AI. Measured against the parts of
  OWASP ASVS 5.0.0 that such a site has: the browser's headers, untrusted input, files, storage, dependencies
  and the build.
- **Not covered:** the host, because the site has none yet, and an outside tester has not looked at it.

## What could be attacked

| What                                | Who might try                  | What stops them                                                                                                                                                       |
| ----------------------------------- | ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The page itself, by injected script | Someone sending a crafted link | A share link's values are each checked against what the control allows. If something got in, the Content Security Policy runs only scripts with that page's own nonce |
| A student's saved work              | Someone using the same device  | Nothing: it is on the device, for whoever uses it. The privacy page says it stays there                                                                               |
| Whoever opens an exported file      | The student who made it        | A cell that starts like a formula is saved as words (finding 2)                                                                                                       |
| A lab data file someone sends       | Its sender                     | At most 1 MB, 8 MB unpacked and 200 rows; read as numbers and words, never run                                                                                        |
| The code, before it ships           | A bad dependency or commit     | A lockfile, known-vulnerability and secret scans on every pull request, and CI actions pinned to a commit                                                             |
| The site's name, in a frame         | A page pretending to be ours   | No page can be framed                                                                                                                                                 |

## Findings

| #   | Finding                                                                                                                                                                  | Risk   | Status                                                                                                                                                                       |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A page asked for with a `Purpose: prefetch` or `next-router-prefetch` header came without the Content Security Policy, and so did "not found" pages under some addresses | Low    | Fixed: every page has it, whatever the request says                                                                                                                          |
| 2   | A table saved as CSV could carry a formula, which a spreadsheet would run for whoever opened it, such as a teacher                                                       | Low    | Fixed: it is saved as words. The Excel file already did this                                                                                                                 |
| 3   | Every answer said which framework the site runs on                                                                                                                       | Low    | Fixed                                                                                                                                                                        |
| 4   | `main` had no branch protection on GitHub; the only guard was a hook on each developer's computer                                                                        | Medium | Fixed 26 December 2026: a pull request and seven passing checks are needed, for administrators too, and `main` cannot be force-pushed or deleted                             |
| 5   | GitHub's secret scanning, push protection and Dependabot alerts were off                                                                                                 | Low    | Fixed 26 December 2026: all three are on                                                                                                                                     |
| 6   | There was no published way to report a security problem                                                                                                                  | Low    | Fixed 26 December 2026: GitHub's private form, named in [SECURITY.md](../../SECURITY.md). An address on the site, for people without a GitHub account, comes with the domain |

## Checked, and right

- **Headers.** HSTS, `nosniff`, a referrer policy, no framing, and no camera, microphone or location, on pages
  and files alike.
- **Content Security Policy.** Scripts need the page's nonce, which is new for every page. `eval`, plugins and
  `<base>` are refused, and connections go only to this site. Styles allow inline ones, because the bench and
  graphs are drawn with them, and a style cannot run code.
- **HTML written by script.** The apparatus figures are written as HTML in many places. All of it is our own
  drawings and numbers from the models. A test opens every simulation from a link full of hostile values.
- **The image service** refuses any address but our own.
- **Storage.** Only the student's work and choices, on the device. No cookies.
- **Dependencies.** None of the 495 checked has a known vulnerability.

The tests are `e2e/tests/security-headers.spec.ts`, `packages/security/test` and `apps/web/test/csv-export.test.ts`.

## When there is a host

Check again on the real address: that HTTPS is forced, that the host keeps these headers and adds no scripts of
its own, that pages with a nonce are never cached, and who can deploy.
