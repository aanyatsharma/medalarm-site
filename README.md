# Doscipline website

The public site for Doscipline: policies, support and security notices. https://aanyatsharma.github.io/medalarm-site/

Plain HTML and CSS, with no JavaScript, cookies, analytics or outside resources. GitHub Pages serves the `docs/` folder. **Don't edit `docs/` by hand**, because the build replaces it.

## Rebuild

The policies come from the private app repo, expected next to this one at `../medalarm/docs/legal`.

```
npm ci                    # first time only
node build.mjs            # build docs/
node build.mjs --check    # is docs/ up to date?
```

Then commit and push. GitHub Pages usually updates within a few minutes.

The build stops, and writes nothing, if a policy still has a `[bracket]` or a draft note, if its version or date doesn't match `VERSIONS.md`, or if a page has a script, an outside resource or a broken internal link.

## Change a policy

1. In the app repo, edit the file in `docs/legal/`. Raise the version and date there and in `docs/legal/VERSIONS.md`.
2. Rebuild, commit and push here.

## Post a security notice

1. In `site.config.mjs`, add the notice to `securityNotices` (there's an example) with `active: true`. Never include user data.
2. Rebuild, commit and push. It appears on **Security notices** and **Home**.
3. Keep it active for at least 90 days. Then set `active: false`, which removes it from Home but keeps it on Security notices, and update `securityAsOf`.

## On release day

Set `released: true` in `site.config.mjs`, but only after every row in the app repo's `docs/legal/REVIEW_NOTES.md` section 1 is true. This removes the "not released yet" lines.
