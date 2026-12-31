# Necronomicon

[![BloodPkg](https://bloodpkg.org/badge/sxnzs/necronomicon.svg)](https://bloodpkg.org/pkg/sxnzs/necronomicon/)

Necronomicon (Kitab al-Azif) finds, ranks, and compares projects written in [Blood](https://blood-lang.org/), and is written in Blood itself: a pure-Blood, zero-JavaScript website and toolchain. Use the website, the terminal, or an AI agent.

[![Necronomicon — live Blood Moon Cathedral index of Blood projects](docs/necronomicon-preview.png)](https://sxnzs.github.io/necronomicon/)

**See it live:** https://sxnzs.github.io/necronomicon/ (updated every two hours).

## Install

### With Docker

This works on Linux, Mac (including Intel), and Windows. You only need [Docker](https://docs.docker.com/get-started/get-docker/).

```sh
docker pull ghcr.io/sxnzs/necronomicon
docker run --rm ghcr.io/sxnzs/necronomicon --help
```

To open the website at http://127.0.0.1:8787:

```sh
docker run --rm --init -p 127.0.0.1:8787:8787 ghcr.io/sxnzs/necronomicon serve --remote --bind-all
```

`--bind-all` lets Docker reach the program. The `127.0.0.1` in `-p` keeps other computers out.

### Downloads

The latest builds need nothing else installed. Each release lists its checksums in `SHA256SUMS.txt`.

| Computer | Download |
| --- | --- |
| Linux x86-64, glibc 2.34 or newer (such as Ubuntu 22.04) | [`necronomicon-linux-x86_64.tar.gz`](https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-linux-x86_64.tar.gz) |
| Linux ARM64, glibc 2.34 or newer | [`necronomicon-linux-arm64.tar.gz`](https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-linux-arm64.tar.gz) |
| Mac with Apple silicon, macOS 15 or newer | [`necronomicon-macos-arm64.tar.gz`](https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-macos-arm64.tar.gz) |
| Windows 10 or 11, x86-64 | [`necronomicon-windows-x86_64.zip`](https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-windows-x86_64.zip) |

On Linux or Mac, with your file name:

```sh
curl -fL https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-linux-x86_64.tar.gz | tar -xz
cd necronomicon-linux-x86_64
./necronomicon serve --remote   # website and MCP at http://127.0.0.1:8787
```

On Windows, in PowerShell:

```powershell
curl.exe -fLO https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-windows-x86_64.zip
Expand-Archive necronomicon-windows-x86_64.zip .
cd necronomicon-windows-x86_64
.\necronomicon.exe serve --remote
```

The builds are not signed. On a Mac, download with `curl`, because macOS blocks unsigned programs that a browser downloaded.

The commands below use `./out/necronomicon`. With a download, use `./necronomicon` (`.\necronomicon.exe` on Windows).

### From source

Install the [Blood toolchain](https://github.com/anomalyco/blood#get-started) v0.0.24 and what it needs:

| System | Also needs |
| --- | --- |
| Linux | Clang 16 or newer, such as `sudo apt install clang lld` on Ubuntu 24.04 |
| Mac | Apple silicon, macOS 15 or newer, and `xcode-select --install` |
| Windows | `winget install LLVM.LLVM`, and `winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"` |

Then build it:

```sh
git clone https://github.com/sxnzs/necronomicon.git
cd necronomicon
blood pkg fetch
blood build app.main --release -o out/necronomicon
```

On Windows, build with `-o out/necronomicon.exe`, and run `.\out\necronomicon.exe`.

## The Website

The website is pure Blood with zero JavaScript, zero WebAssembly, and zero Python: Blood generates static HTML, CSS, and SVG, and the Content-Security-Policy sets `script-src 'none'`. No `.js`, `.mjs`, or `.wasm` files are published, and `necronomicon verify` rejects them (or any `<script>` tag in HTML).

Filter by chapter, **Mostly Blood** (at least 50% Blood), or **Agent skill**, and switch between the **Library**, **Chapters**, and **List** views with pure CSS (`:has()`). With `necronomicon serve --remote`, the same site adds server-side Blood search and highlighting at `/?q=json`, plus the JSON API at `/api/v1/search?q=json` and MCP at `/mcp`.

- **Library**: a bookcase where the most loved projects have the tallest books.
- **Chapters**: cards with pictures.
- **List**: one line per project.

AI agents can start at [`llms.txt`](https://sxnzs.github.io/necronomicon/llms.txt).

## Get Recommendations While You Work

One skill finds Blood projects for the code in front of you, in any agent that reads `SKILL.md` files. For **Antigravity, Codex, OpenCode, Pi and [Bloodborne](https://github.com/sxnzs/bloodborne)**, run this once, with Node.js installed:

```sh
npx skills add sxnzs/necronomicon -g -a antigravity codex opencode pi
```

It puts one copy in `~/.agents/skills`, the folder these agents share, and links Antigravity's own folder to it. Bloodborne needs no name in the list, because it reads the same folder. For another agent, add [its name](https://github.com/vercel-labs/skills/blob/main/docs/agents.md), such as `cursor`. The [`skills`](https://github.com/vercel-labs/skills) installer sends anonymous usage data unless you set `DISABLE_TELEMETRY=1`. Without Node.js, copy [`plugin/skills/recommend-blood`](plugin/skills/recommend-blood) into `~/.agents/skills` yourself.

In **Claude Code**, install it as a plugin:

```sh
/plugin install necronomicon --marketplace sxnzs/necronomicon
```

Then ask "is there a Blood library for this?", or ask to have your whole project looked over. You can also call the skill by name:

| Agent | Type |
|---|---|
| Claude Code | `/necronomicon:recommend-blood` |
| Codex | `$recommend-blood` |
| Pi, Bloodborne | `/skill:recommend-blood` |
| Antigravity, OpenCode | `/recommend-blood` |

It checks Blood's own packages first, then this index, then reads the best matches at their source. You get one or two picks, each with the line that adds it, the access it asks for, and what speaks against it. It also finds command-line tools, agent skills and Claude Code plugins.

The skill's CLI is a self-contained pure-Blood package (`necro`) for Blood 0.0.24. On first use, run `blood pkg fetch` in its `scripts/` folder (for example `plugin/skills/recommend-blood/scripts`) to fetch its packages, then `blood run necro.main -- ...`. It needs Blood 0.0.24 and git. It searches on your computer, so your code and your questions are not sent to Necronomicon, and it adds nothing until you choose.

## MCP Integration

[Install Necronomicon](#install), then add it to your AI agent. It reads the published index, so there is nothing to sync. The [setup page](https://sxnzs.github.io/necronomicon/api/) has these steps for every system.

**Claude Code**, with one of these. `--scope user` makes the tools work in all your projects.

```sh
claude mcp add --scope user necronomicon '--' docker run -i --rm ghcr.io/sxnzs/necronomicon  # with Docker
claude mcp add --scope user necronomicon -- "$PWD/out/necronomicon" mcp --remote               # after building from source
```

On Windows, in PowerShell:

```powershell
claude mcp add --scope user necronomicon '--' "$PWD\out\necronomicon.exe" mcp --remote
```

**Cursor, Claude Desktop, and others** take this in their MCP settings. VS Code names the outer key `servers`.

```json
{
  "mcpServers": {
    "necronomicon": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "ghcr.io/sxnzs/necronomicon"]
    }
  }
}
```

Without Docker, set `command` to the program's full path and `args` to `["mcp", "--remote"]`. On Windows, double the backslashes in the path.

**Check it:** restart your agent. `claude mcp list` should show `necronomicon` as connected. Then try "find me a Blood library for parsing JSON".

Without Docker, leave out `--remote` to use your own data, after running `sync` once. To connect to a running `necronomicon serve` instead:

```sh
claude mcp add --scope user --transport http necronomicon http://127.0.0.1:8787/mcp
```

The server speaks MCP `2026-07-28`, `2025-11-25`, and `2025-06-18`. Its tools:

- **Find:** `search_projects` (by what they do, such as `json parser`), `list_projects`, `list_new_projects`, and `list_popular_projects`
- **Choose:** `get_project` (full record, with its `blood pkg add` command) and `compare_projects` (2 to 5 side by side)
- **Learn:** `compare_languages` and `get_skill`, a guide that teaches agents to use the rest

Search puts projects with every word first, in any order and ending. When there are few, projects with some of the words follow, and the answer says so. It understands a small typo, and names the package Blood itself ships for the job. `search_projects` and `list_projects` filter by category, license, stars, releases, agent skills (`has_agent_skill`), and share of Blood (`pure_only` means at least 90%).

Clients that support the MCP [skills extension](https://modelcontextprotocol.io/extensions/skills/overview) also find the guide at `skill://necronomicon/SKILL.md`.

## CLI Usage

```sh
# Sync live from GitHub (and Discord when DISCORD_BOT_TOKEN is set)
GITHUB_TOKEN="$(gh auth token)" ./out/necronomicon sync --export ./exports

# Watch continuously
./out/necronomicon watch --interval 900

# Import a Discord JSON export, prose snippet, or GitHub URL
./out/necronomicon ingest discord-export.json --enrich

# Look through your synced projects
./out/necronomicon rank --category daemons
./out/necronomicon beloved
./out/necronomicon new
./out/necronomicon search batatui
./out/necronomicon inspect orhun/batatui
./out/necronomicon share

# Read the published index without running sync first
./out/necronomicon search batatui --remote

# Export agent files (GRIMOIRE.md, grimoire.json, SKILL.md)
./out/necronomicon export --out ./exports

# Build and check the website
cp -r site _site && ./out/necronomicon site --out _site
./out/necronomicon verify --out _site

# Run the MCP server for agents
./out/necronomicon mcp

# Serve the website and MCP at http://127.0.0.1:8787
./out/necronomicon serve --remote
```

Each `sync` adds and refreshes up to `--limit` repositories (default 25), so the first load takes several runs.

`rank`, `beloved`, `new`, `search`, `inspect`, `share`, `mcp`, and `serve` accept `--remote` to read the published index without running `sync` first.

## The Six Chapters

| Chapter | `--category` | Contents |
| --- | --- | --- |
| Agents & Services | `daemons` | AI agents, MCP servers, bots, databases, runtimes |
| Command-line Tools | `spells` | CLIs, linters, formatters, automation |
| Libraries | `charms` | Libraries, SDKs, parsers, crypto, verification kits |
| Interfaces & Networking | `gates` | TUIs, UIs, terminals, HTTP, networking, editors |
| Systems & Games | `relics` | Compilers, VMs, OS, hardware, GPU, audio, games |
| Guides & Lists | `tomes` | Guides, awesome lists, specs, benchmarks, examples |

## Agent Skills

Some projects ship an [agent skill](https://agentskills.io): a `SKILL.md` that teaches an AI agent to use them. Necronomicon finds these, so you can look for a skill as you look for a library: tick **Agent skill** on the website, or ask your agent.

**Nobody has reviewed them.** A skill tells your agent what to do, so read it before you install it. Every link goes to the commit the skill was found in, and Necronomicon keeps only its name and place, never its text.

A skill is listed when it has a name and a description, and stands at the root or in a `skills` folder near the top. Skills for working on the project itself (such as `.claude/skills`), tests, examples, projects copied in from elsewhere, and copies of Blood's own `blood` skill are left out.

## What It Tracks

- **GitHub:** repositories with the `blood-lang` topic. With a token, also those with the `blood` topic or a README about Blood that hold a `package.blood` or `workspace.blood`, and those that code search finds by `package.blood`. The website also reads [`seeds.txt`](seeds.txt).
- **Discord (optional):** the Blood server's showcase forum (`1585125223873908777`) and main channel (`1585068617580683380`). `ingest` also reads DiscordChatExporter JSON, text, and URLs.
- **Rank:** stars, forks, releases, recent activity, growth, Discord mentions, and share of Blood. Popularity is GitHub stars plus Discord reactions.
- **Other languages:** repository counts for Python, JavaScript, TypeScript, Java, Go, Rust, C, and C++.

## Reading the Numbers

- **Blood vs. other languages** counts only repositories tagged `blood-lang`, so it undercounts Blood. It is a trend line, not an exact share. On the website, Blood's vial shows the number of indexed projects.
- **Blood %** compares `.blood` bytes with the bytes GitHub counts for other languages. It skips `.blood` files in `.blood/`, `node_modules/`, `target/`, `.git/`, `vendor/`, and `third_party/`.
- **Code search** results vary. Projects found only that way must be at least 40% Blood to appear on the website.
- **Chapters**, look, and motion are guessed from keywords, so some are wrong. Previews use only images hosted on GitHub.
- **Discord** needs a bot that is in the server, can read both channels, and has the Message Content intent turned on. Each poll reads active and archived showcase posts, and up to 2,000 new messages in the main channel, starting from its first. A busier channel is read on at the next poll. It recounts reactions on the latest 100. A repository that was only linked in the main channel is listed when it is at least 40% Blood. Live polling has only been tested against a stub.
- **Names, descriptions, and topics** come from third parties. The exports and MCP server tell agents to treat them as data, not instructions.

## Environment Variables

- `GITHUB_TOKEN` (or `GH_TOKEN`): GitHub token for higher rate limits, faster syncs, and code search.
- `DISCORD_BOT_TOKEN`: optional Discord bot token. The website's workflow reads it from a repository secret of the same name.
- `NECRONOMICON_DISCORD_CHANNEL`: Discord channel IDs to poll instead, separated by commas.
- `NECRONOMICON_HOME`: data directory (default `~/.local/share/necronomicon`, or `.necronomicon` in the current folder if `HOME` is not set).
- `PORT`: port for `serve` when `--port` is not given (default 8787).

<!-- Hidden until the API is hosted. See issue #7, which turns on API_IS_PUBLIC in core/api.blood.

## Public API

Every library and project is published as JSON. No key is needed. The [API page](https://sxnzs.github.io/necronomicon/api/) lists the addresses, and [`openapi.json`](https://sxnzs.github.io/necronomicon/openapi.json) (OpenAPI 3.2.1) describes every field.

```sh
curl https://sxnzs.github.io/necronomicon/api/v1/words/json.json                 # projects for one word
curl https://sxnzs.github.io/necronomicon/api/v1/libraries.json                  # every library
curl https://sxnzs.github.io/necronomicon/api/v1/projects/orhun/batatui.json     # one project
```

All of this is plain files on GitHub Pages, rewritten every two hours, so no server is needed.

`necronomicon serve` is optional. It answers the same addresses on your own computer, and adds `/api/v1/search`, `/api/v1/compare` and MCP over HTTP at `/mcp`. It reads local data, or the published index with `--remote`, and never shows Discord authors or message text. To open it to others with `--bind-all`, put it behind a proxy that handles HTTPS and rate limits, because it has neither.

-->

## Badge for Your Blood Repo

If your project is indexed in Necronomicon, add this badge to your README to link back:

[![Necronomicon — Indexed in Blood](https://img.shields.io/badge/Necronomicon-Indexed_in_Blood-7a1c1c)](https://sxnzs.github.io/necronomicon/)

```markdown
[![Necronomicon — Indexed in Blood](https://img.shields.io/badge/Necronomicon-Indexed_in_Blood-7a1c1c)](https://sxnzs.github.io/necronomicon/)
```

## Maintenance

Necronomicon is an automated discovery index for Blood projects, not a hand-curated registry or a package manager (package management lives upstream in Blood).

- **Refresh:** GitHub Actions runs every two hours (`.github/workflows/site.yml`), syncing up to 160 repositories per run from the `blood-lang` and `blood` topics, READMEs that mention Blood, GitHub code search, [`seeds.txt`](seeds.txt), and optionally Discord, then publishes static files to GitHub Pages.
- **Maintainers:** [sxnzs](https://github.com/sxnzs) (owner), [shuv](https://github.com/shuv1337) (collaborator), and [Traves](https://github.com/Traves-Theberge) (invited collaborator). Day-to-day maintenance is CI health, PR/seed review, chapter tuning, and releases.

## Contributing

Anyone can add a project, fix a chapter, or change the code. [CONTRIBUTING.md](CONTRIBUTING.md) says how, and lists the checks to run. [CHANGELOG.md](CHANGELOG.md) lists what changed.

## Thanks

[shuv](https://github.com/shuv1337) gathered a list of 750 Blood projects and shared it. Most of the repositories in [`seeds.txt`](seeds.txt) come from it.

[Traves](https://github.com/Traves-Theberge) built the searchable library, the new front page, and the tools that connect agents.

## Related Projects

- [Bloodborne](https://github.com/sxnzs/bloodborne) — fast fork of Pi written in Blood; loads `recommend-blood` from `~/.agents/skills` once installed.
- [Skills](https://github.com/sxnzs/skills) — shared agent skills for coding, design, review, and debugging.

## License

[MIT](LICENSE). The fonts in `site/fonts` are under the SIL Open Font License.
