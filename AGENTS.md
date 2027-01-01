## Agent skills

### Issue tracker

GitHub issues in `DDorch/aikidoagro`, managed with the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: root `GLOSSARY.md` plus `docs/adr/`. See `docs/agents/domain.md`.

### Site copy

Writing or editing user-facing site text — page prose, footer, buttons, meta
descriptions? Follow `CODING_STANDARDS.md` § « Rédaction des textes visibles »:
club voice, the tics observed in this repo each with its rewrite, counts read
from data.

### Change reports

In every work report, include links to the pages the change affects, under the
deployed base URL `https://ddorch.github.io/aikidoagro/`, plus links to the
sources used (source site pages, attached documents). Don't wait to be asked.

### Publication of 3D motion

The 3D motion of a technique (kamae media, `public/kamae/`) goes online only after the
maintainer has validated the modelling of that motion. Until then, review it in the local
gallery of the kamae repository. Never commit kamae media to this repository before
validation.

### Git worktrees

All work happens in a dedicated git worktree; never switch the branch of the main checkout. For every new task — feature creation or bug resolution — create a worktree from an up-to-date `main` before editing any file:

```
git worktree add -b <type>/<short-slug> .worktrees/<short-slug> main
```

The main checkout stays on `main` and clean. Commit and push from the worktree; remove it (`git worktree remove .worktrees/<short-slug>`) once the branch is merged. A push to `main` deploys the site (GitHub Pages, `.github/workflows/deploy.yml`) — merging publishes straight to production, so merge only with the test suites green (`npm test`, `npm run test:dom`).

### Language

Issues, commits, code comments, and replies to the maintainer: French. This file stays English.
