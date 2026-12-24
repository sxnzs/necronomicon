# Contributing

You don't need an invite. Everything here is open to anyone with a GitHub account.

## Add a project

Pick whichever is easiest:

- Add the `blood-lang` topic to the repository on GitHub. The site picks it up by itself.
- [Fill in the form](https://github.com/sxnzs/necronomicon/issues/new?template=add-project.yml).
- Add the repository's link to [`seeds.txt`](seeds.txt), one per line, and open a pull request. This is best for long lists. Repeats are harmless.

The site refreshes every six hours and reads up to 160 repositories each time, so a long list takes a few refreshes to appear.

## Fix a chapter

Chapters are guessed from keywords in a project's name, description and topics. The keywords are in [`core/lore.blood`](core/lore.blood). If a project is in the wrong place, open an issue or adjust them.

## Change the code

You need the [Blood toolchain](https://blood-lang.org/) v0.0.21.

1. Fork the repository and make a branch.
2. Make your change. [`AGENTS.md`](AGENTS.md) has the project's rules, for people and agents alike.
3. Run `blood check`, `blood test` and `blood lint`. If you touched the website's search, also run `node --test tests/*.test.mjs`.
4. Open a pull request that says what changed and why. For visual changes, add a screenshot.

The [README](README.md#cli-usage) shows how to sync a few projects and build the website locally.

For anything large, open an issue first so we can agree on the direction.

## The public server

It runs the Docker image behind nginx. [`deploy/README.md`](deploy/README.md) explains how to set it up, update it and check it. Its address is `HOSTED_URL` in `core/api.blood`, and is also written in the README.

## Publish a release

Maintainers only. Set `VERSION` in `core/model.blood` and merge it, then push a matching tag:

```sh
git tag v0.1.0 && git push origin v0.1.0
```

The `Release` workflow builds for Linux, Mac and Windows, checks that each build answers, and publishes the downloads and the Docker image `ghcr.io/sxnzs/necronomicon`.

After the first release:

- Check that `docker pull ghcr.io/sxnzs/necronomicon` works without signing in. GitHub may start the package as private; if so, make it public in the package's settings.
- Set `RELEASE_IS_OUT` in `core/api.blood` to true, and take the "Downloads" section of the README out of its comment, so people are sent to the downloads and the published image. In the README, also change the Docker commands to that image.

A new version of Blood needs a new version and checksums in both workflows and the `Dockerfile`, and `BLOOD_VERSION` in `core/api.blood`.
