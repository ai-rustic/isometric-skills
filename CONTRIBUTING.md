# Contributing

## Commit messages: always English

Every commit in this repository is written in **English**: the subject line and the body. This applies to people and to coding agents, and it overrides any other team or workspace convention (for example a rule to write commit bodies in another language).

Format:

```
<type>(<ISSUE-ID>): <short summary in the imperative>

Flow:   step → step → step
Change: what changed, in plain words
Check:  what was tested and the result
```

- `type`: `feat`, `fix`, `refactor`, `test`, `docs`, `chore`.
- `ISSUE-ID`: the tracking issue, when there is one (e.g. `COMP-903`).
- Small commits (rename, typo, config) need only the subject line.
- For a `fix`, mark the failing step in the flow with `[✗ ...]`, then add `Bug:`, `Cause:` and `Fix:` lines.
- No tool or agent attribution lines (`Co-Authored-By: ...`, `Generated with ...`).

Before you push, both commands must print nothing:

```bash
git log --format=%B main..HEAD | grep -iE "co-authored|generated with"
git log --format=%B main..HEAD | grep -P "[^\x00-\x7F→✗·×]"   # non-English characters
```

## Code and docs

- Edit the drawing library only in `lib/`, then run `npm run sync` to copy it into every skill.
- Run `npm test` before you push.
- Flow documentation in `docs/flows/` is written in Vietnamese; everything else (README, skills, code comments) is in English.
