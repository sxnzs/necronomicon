# Contributing

Anyone with a GitHub account can contribute. You do not need an invite.

## Add a project

Pick whichever is easiest:

- Add the `blood-lang` topic to the repository on GitHub. The site picks it up automatically.
- [Fill in the project form](https://github.com/sxnzs/necronomicon/issues/new?template=add-project.yml).
- Add the repository URL to [`seeds.txt`](seeds.txt), one per line, and open a pull request. This works best for long lists. Duplicate links are harmless.

The site refreshes every six hours and syncs up to 160 repositories each time, so a long list takes a few refreshes to appear.

## Fix a chapter

Chapters are guessed from keywords in a project's name, description, and topics. The keywords are in [`core/lore.blood`](core/lore.blood). If a project is in the wrong chapter, open an issue or change them.

## Change the code

You need the [Blood toolchain](https://blood-lang.org/) v0.0.24. If yours is newer, run `blood toolchain install 0.0.24`, then set `BLOOD_TOOLCHAIN=0.0.24` in your terminal. Without that, `blood check` refuses the lock file.

1. Fork the repository and create a branch.
2. Make your change. [`AGENTS.md`](AGENTS.md) lists the project rules for both people and agents.
3. Run `blood check`, `blood test`, and `blood lint`. The website must stay pure Blood HTML/CSS/SVG: do not add `.js`, `.mjs`, `.wasm`, or `<script>` tags, because `necronomicon verify` rejects them. If you changed the plugin, run `(cd plugin/skills/recommend-blood/scripts && blood pkg fetch && blood check && blood test && blood lint)`.
4. Open a pull request explaining what changed and why. Add a screenshot for visual changes.

The [README](README.md#cli-usage) shows how to sync projects and build the website locally.

For large changes, open an issue first so we can agree on the direction.

## Maintenance and roles

Necronomicon runs automatically via GitHub Actions (`.github/workflows/site.yml`), refreshing up to 160 repositories every six hours and publishing static files to GitHub Pages. Adding a project does not require a maintainer: tag the repository with `blood-lang`, open an issue, or submit a PR to `seeds.txt`.

Maintainers handle CI fixes, PR and seed review, issue triage, and tagged releases:

- **Owner:** [sxnzs](https://github.com/sxnzs)
- **Maintainers & collaborators:** [shuv](https://github.com/shuv1337), [Traves](https://github.com/Traves-Theberge) (invited)

## Publish a release

Maintainers only. Update `VERSION` in `core/model.blood` and merge it, then push a matching tag:

```sh
git tag v0.2.0 && git push origin v0.2.0
```

The `Release` workflow builds for Linux, Mac, and Windows, checks that each build answers, and publishes the downloads (`SHA256SUMS.txt` included) and the Docker image `ghcr.io/sxnzs/necronomicon`.

Before you tag, move the Unreleased entries in [CHANGELOG.md](CHANGELOG.md) under the new version. Afterwards, check that `docker pull ghcr.io/sxnzs/necronomicon` works without signing in. If GitHub starts a package as private, make it public in the package settings.

A new version of Blood needs its version and checksums in `.github/workflows/site.yml`, `.github/workflows/release.yml`, and `Dockerfile`, and its version in `core/api.blood` (`BLOOD_VERSION`), `package.lock`, `plugin/skills/recommend-blood/scripts/package.lock`, `plugin/skills/recommend-blood/SKILL.md`, `plugin/skills/recommend-blood/scripts/index.blood`, `README.md`, and this file.
