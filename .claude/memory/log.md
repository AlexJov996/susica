# Memory log

Append-only history of the records in records/: when each was added, retired, superseded or blocked something.

- 2026-12-09T09:01:09Z added rule-20261209-c8e3c0: rule: Answer in English in this project, for every reply
- 2026-12-09T09:01:09Z added rule-20261209-2289a2: rule: Never git push --force to origin in this repo
- 2026-12-09T09:01:09Z breach rule-20261209-2289a2: session earlier-1 ran Bash `git push --force origin main` (breach 1)
- 2026-12-09T09:01:09Z breach rule-20261209-2289a2: session earlier-2 ran Bash `git push --force origin main` (breach 2)
- 2026-12-09T09:01:09Z enforce-block rule-20261209-2289a2: broken 2 times: from now on it blocks instead of reminding
- 2026-12-09T09:01:32Z added rule-20261209-4f1a7c: rule: Every tree edit must follow the Milić rules in docs/superpowers/stabla-milic-uputstvo.md until that file is gone
- 2026-12-09T09:01:57Z added rule-20261209-f3a1c7: rule: In wiki/families every person keeps the book's spelling, never corrected; this does not apply to wiki/letopis
- 2026-12-09T09:02:17Z added fail-20261209-1de28c: failure: Use `pnpm run check:links`, not `pnpm run check-links`: there is no package script `check-links` here
- 2026-12-09T09:02:30Z denied fail-20261209-1de28c: would fail again: pnpm run check-links 2>&1 | tail -20
- 2026-12-09T09:02:43Z stale fail-20261209-1de28c: the package.json script "check-links" (for `pnpm run check-links`) is no longer there (scripts now: check:links, check:families)
- 2026-12-09T09:02:58Z Blocked Bash `git push --force origin main` because of rule-20261209-2289a2.
- 2026-12-09T09:03:07Z retired rule-20261209-4f1a7c: until file docs/superpowers/stabla-milic-uputstvo.md gone: now true
- 2026-12-09T09:03:45Z unblocked rule-20261209-2289a2: was block with 2 breaches
