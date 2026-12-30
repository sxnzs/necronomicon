# Changelog

Changes that people who use Necronomicon will notice. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

## [0.2.0] - 2026-12-30

We invited [Traves](https://github.com/Traves-Theberge) to join Necronomicon as a maintainer. Thanks, Traves, for building the website's search, the MCP setup page, and the Docker image.

### Added

- Get recommendations while you work: one skill for Claude Code, Antigravity, Codex, OpenCode, Pi, Bloodborne and other agents that reads your project and suggests Blood packages, tools and agent add-ons, each with the line that adds it.
- Find projects that ship an agent skill: a filter on the website, `has_agent_skill` for agents, and a link to each skill at the commit it was found in. Nobody has reviewed the skills.
- Filter the website by **Mostly Blood** (at least 50% Blood).
- See on the website how many `.blood` files a project vendors, and how projects are counted.
- Point agents to [`llms.txt`](https://sxnzs.github.io/necronomicon/llms.txt), on the website and from `serve`.
- Check a built website with `necronomicon verify --out DIR`.
- See in a search, from an agent or the terminal, which package Blood itself ships for the job, with the line that adds it.
- Mistype a word in a search from an agent or the terminal and still find what you meant. The answer says what it searched for.
- Run a built-in pure-Blood smoke check of MCP and the website with `necronomicon smoke BIN SITE_DIR`, replacing `.github/scripts/smoke.py`.
- Add a project's single non-root library package with a `--path=...` `blood pkg add` command ([#29](https://github.com/sxnzs/necronomicon/issues/29)).
- Read the published index from the terminal with `--remote`, without running `sync` first: `search`, `inspect`, `rank`, `beloved`, `new`, and `share` now take it, as `mcp` and `serve` did ([#34](https://github.com/sxnzs/necronomicon/issues/34)).
- Get help after a typo in the terminal: `inspect`, commands, and options suggest the closest name, and `rank --category` says what each chapter holds ([#31](https://github.com/sxnzs/necronomicon/issues/31)).
- Search the published website from a box above the library, still with no JavaScript. The words you type go to the project's search server, hosted by Cloudflare.
- Write the index as one binary file for a search server with `necronomicon pack --out FILE`.

### Changed

- Bring back the blood moon cathedral on the website, still with no JavaScript. Every project is an insect in its chapter's window: the seven most loved in the middle, the rest beside them, larger near the top. Blood draws them again at each sync.
- Rewrite the website in pure Blood with zero JavaScript or WebAssembly: `script-src 'none'`, pure CSS `:has()` views, filters, and tabs, server-side Blood search and highlighting on `necronomicon serve`, and no `.js` or `.wasm` files (enforced by `necronomicon verify`).
- Port the `recommend-blood` skill CLI from Python 3.10 to pure Blood 0.0.24, leaving zero `.py` files in the repository.
- Upgrade to Blood 0.0.24.
- Optimize core search, site rendering, string helpers, and benchmarks.
- Find many more Blood projects on GitHub: every repository with the `blood-lang` topic, and those with the `blood` topic or a README about Blood that hold a `package.blood` or `workspace.blood`. Before, a sync read only the first 200 of the topic.
- Refresh the website every two hours instead of six.
- List a repository that was only linked in Discord's main channel when it is at least 40% Blood.
- Show the closest projects when none has every word of a search, and say so. Before, such a search found nothing.
- Sort projects into chapters by what they say they are, so a game that runs in the browser is a game, and an experimental client is a client.
- Refuse unknown options, wrong numbers, and extra words on the command line instead of ignoring them. `--no-github` now makes no request to GitHub at all.
- `necronomicon share --json` now outputs the language adoption counts (`adoption`) instead of the full `grimoire.json` project list ([#32](https://github.com/sxnzs/necronomicon/issues/32)).
- Offer the downloads and the Docker image on the setup page.
- Sync faster with a GitHub token: ask for many projects at once, and skip file lists that have not changed.
- Leave cache folders (`.blood/`, `node_modules/`, `target/`, `.git/`) and vendored code (`vendor/`, `third_party/`) out of a project's share of Blood.

### Fixed

- Keep the last good language counts when GitHub's census fails ([#26](https://github.com/sxnzs/necronomicon/issues/26)).
- Refuse `watch --interval` shorter than 60 seconds ([#27](https://github.com/sxnzs/necronomicon/issues/27)).
- Read every new message in a busy Discord channel. Before, a poll skipped those between its first 500 and the latest 100.
- Say what a Discord bot lacks when Discord refuses it or hides the text of messages.
- Leave deleted repositories out, and list a renamed one once, under its new name.
- Keep the MCP server running after a message it cannot read.
- Refuse a damaged index file instead of replacing it with an empty one.
- Show names and descriptions from projects as one plain line, without control characters.
- Name the filter that hides the matches when a search finds nothing.
- Keep a project's last count on the website when GitHub fails to send its file list, instead of showing no Blood.
- Skip GitHub addresses that are not repositories, such as gists, `docs.github.com`, and `github.com/apps`, when reading a text or Discord ([#33](https://github.com/sxnzs/necronomicon/issues/33)).
- Fetch Blood's packages, and install the Blood version that builds Necronomicon, in the setup page's steps for building from source.
- Escape names and descriptions from projects in `GRIMOIRE.md` and in the answers to agents, so they cannot add links or HTML.

## [0.1.0] - 2026-12-25

The first release.

### Added

- Track Blood projects from GitHub, and optionally Discord, with the `necronomicon` program. Find, rank, and compare them in the terminal.
- Browse them on a website, sorted into six chapters. [Traves](https://github.com/Traves-Theberge) built its search, its three views, and the wall of most loved projects ([#4](https://github.com/sxnzs/necronomicon/pull/4)).
- Connect an AI agent over MCP, with eight tools and a guide that teaches agents to use them. Traves also made the setup page, the Docker image, and the downloads for Linux, Mac, and Windows ([#3](https://github.com/sxnzs/necronomicon/pull/3)).
- Start from about 1,000 projects in `seeds.txt`. Most come from [shuv](https://github.com/shuv1337), who shared a list and sent 16 pull requests.

[Unreleased]: https://github.com/sxnzs/necronomicon/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/sxnzs/necronomicon/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/sxnzs/necronomicon/releases/tag/v0.1.0
