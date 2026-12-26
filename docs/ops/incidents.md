# When something breaks

For whoever is on call: Mortey at first. **Nothing here has been rehearsed.** Rehearse going back to an earlier
version once, on staging, before launch.

## How bad is it?

| Level | What it means                                                                      | Start within                       |
| ----- | ---------------------------------------------------------------------------------- | ---------------------------------- |
| SEV1  | The site is down for everyone, saved work is being lost, or something unsafe shows | At once                            |
| SEV2  | An experiment cannot be finished, or a result is wrong                             | The same day                       |
| SEV3  | One feature is worse than it should be                                             | 5 working days, as any other fault |

A **wrong result** is at least SEV2 even if few notice: teachers have to be able to trust the numbers.

## First, in this order

1. **Is it us?** Open the site on a phone with Wi-Fi off, then <https://www.cloudflarestatus.com>.
2. **Did it start with a release?** Then go back to the one before it, now.
3. **Say so,** where people will see it, in one plain sentence with the time of the next update.
4. Only then look for the cause.

Anyone who has opened the site before still has the lab on their device, so a class can usually carry on with no
site at all. Tell the teacher that first.

## Going back to the version before

In Cloudflare: Workers & Pages, the site's Worker, Deployments, then Rollback on the last good one. Or from the
repository, `bunx wrangler rollback`. It takes a little while to reach everywhere. Then:

- **Devices that took the bad version** keep it until they next open the site with a connection, then change over
  by themselves. If the bad version stops the page opening at all, they need the browser's "clear site data", **which
  also deletes saved work.** Ask them to wait for a fix first.
- **Work saved by the newer version** still opens in the older one, unless the experiment's major version changed.
  Then it is left alone, and opens again when the newer version returns (ADR 0075).
- Put the fix on a branch and through CI as usual. A fix made in a hurry is how the second incident starts.

## Kinds of fault

| What you see                            | Look at                                                                                                                                                               |
| --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A blank page, or nothing responds       | The browser's console. "Refused to execute" means the Content Security Policy: set `CSP_MODE=report` to turn it down while you find out why                           |
| Works for some people only              | An old service worker, or one browser. Ask which browser, and whether a private window works                                                                          |
| "My work is gone"                       | Same device and browser? A private window, or clearing site data, loses it. There is no copy anywhere else                                                            |
| A wrong number                          | The seed and version printed under the figure rebuild the same apparatus. Correct it with a new major version, and add it to [corrections](../content/corrections.md) |
| The bill, or the number of pages, jumps | Cloudflare's request graph. The spending limit stops the whole site when it is reached                                                                                |

## Problem reports

| Kind                               | First answer within |
| ---------------------------------- | ------------------- |
| A concern about a child's safety   | 1 working day       |
| A problem that is stopping a class | 1 working day       |
| Anything else                      | 5 working days      |

Reports come through the forms on GitHub, for a fault or for a physics error. Security problems come
through its private form ([SECURITY.md](../../SECURITY.md)), which only the maintainers can read. A contact address on the site is still
to come, with the domain: many teachers have no GitHub account, and a concern about a child must never go in a
public report.

## Afterwards

Within 5 working days of a SEV1 or SEV2, write down what happened, when, what it did to students, why, and what
stops it happening again. Say what failed, not who. Then add the test that would have caught it, and a line in
[past bugs](../explanation/past-bugs.md).
