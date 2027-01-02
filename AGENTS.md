## Agent skills

### Issue tracker

Filing, triaging, or closing issues? Conventions and `gh` commands: `docs/agents/issue-tracker.md`.

### Triage labels

Applying a triage label? The skill's roles map to this repo's labels in `docs/agents/triage-labels.md`.

### Domain docs

Exploring the codebase or naming a domain concept (issue titles, test names)? `GLOSSARY.md` is the vocabulary, `docs/adr/` the decisions — consumption rules: `docs/agents/domain.md`.

### Site copy

Writing or editing any user-facing site text (page, footer, button, meta description)? Follow `CODING_STANDARDS.md` § « Rédaction des textes visibles »: club voice, observed tics each with its rewrite.

### Change reports

In every work report, include links to the pages the change affects, under the deployed base URL — production `https://aikidoagro.pages-perso.free.fr/` (free.fr, published by the freebox daemon from `main`) and pre-release `https://ddorch.github.io/aikidoagro/` (GitHub Pages, from `dev`) — plus links to the sources used (source site pages, attached documents). Don't wait to be asked.

### Publication of 3D motion

The 3D motion of a technique (kamae media, `public/kamae/`) goes online only after the maintainer has validated the modelling. Until then, review it in the local gallery of the kamae repository. Never commit kamae media to this repository before validation.

### Git worktrees

Every task — feature or bugfix — starts in its own worktree from an up-to-date `main`, before editing any file:

```
git worktree add -b <type>/<short-slug> .worktrees/<short-slug> main
```

The main checkout stays on `main`, clean. Commit and push from the worktree; remove it once the branch is merged. Deployment model (map #82): `dev` feeds GitHub Pages (pre-release, noindex — `.github/workflows/deploy.yml`); `main` feeds the free.fr production site through the freebox daemon (`deploy/freebox/`), which publishes `main` within about 5 minutes of its merge. Merge only with the test suites green (`npm test`, `npm run test:dom`): the daemon replays them before publishing.

### Language

Issues, commits, code comments, and replies to the maintainer: French. This file stays English.