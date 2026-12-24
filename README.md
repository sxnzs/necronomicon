# Necronomicon

**Kitab al-Azif**: a live tracker of the Blood ecosystem, written in Blood. It ranks projects by traction and love, sorts them into six chapters, measures Blood against other languages on GitHub, and serves it all to people as a website and to agents as files and an MCP server.

**See it live: https://sxnzs.github.io/necronomicon/** (updated every six hours)

## What It Tracks

- **Discord (hybrid):** the Blood server's showcase channel (`1585125223873908777`) and main channel (`1585068617580683380`), including reactions, via official Discord Bot API v10 when `DISCORD_BOT_TOKEN` is set, plus manual `ingest` of DiscordChatExporter JSON / text / URLs.
- **GitHub discovery & traction:** discovers repositories via `topic:blood-lang` (most-starred and most recently updated) and `filename:package.blood`, then ranks them by stars, forks, releases, recency, star/fork velocity, Discord provenance, and Blood purity.
- **Love, looks and motion:** ranks projects by GitHub stars plus Discord reactions, and reads each README for a preview image, whether it moves, and its visual style.
- **Blood vs. Regular Languages:** GitHub Linguist does not recognize `.blood` files yet, so Necronomicon scans each repository's Git tree directly to sum `.blood` bytes and compares them against `/repos/{owner}/{repo}/languages` and a GitHub-wide census (`Python`, `JavaScript`, `TypeScript`, `Java`, `Go`, `Rust`, `C`, `C++`).

## The Six Chapters

| Chapter | Lore name | Slug | Contents |
| --- | --- | --- | --- |
| Agents & Services | Daemons & Outer Entities | `daemons` | AI agents, MCP servers, daemons, bots, databases, runtimes |
| Command-line Tools | Incantations & Spells | `spells` | CLIs, utilities, linters, formatters, workflows, automation |
| Libraries | Charms, Seals & Wards | `charms` | Libraries, SDKs, codecs, parsers, crypto/auth, verification kits |
| Interfaces & Networking | Gates & Thresholds | `gates` | TUIs, UIs, terminals, HTTP/RPC/QUIC, networking, editors, LSPs |
| Systems & Games | Relics & Strange Instruments | `relics` | Compilers, VMs, OS/hardware, GPU, shaders, audio, engines, games |
| Guides & Lists | Tomes & Chronicles | `tomes` | Guides, awesome lists, specs, benchmarks, examples, research |

## Install

You do not need this to use the [API](#public-api) or [MCP](#mcp-integration).

Use Docker on any computer. Without it, Necronomicon runs on Linux (x86-64 and ARM64), Macs with Apple silicon, and Windows 10 or 11 (x86-64).

### With Docker

This works the same on Linux, Mac (Intel too) and Windows, and needs nothing but [Docker](https://docs.docker.com/get-started/get-docker/):

```sh
docker build -t necronomicon https://github.com/sxnzs/necronomicon.git
docker run --rm necronomicon --help
```

To open the website, API and MCP server at http://127.0.0.1:8787:

```sh
docker run --rm --init -p 127.0.0.1:8787:8787 necronomicon serve --remote --bind-all
```

`--bind-all` lets Docker reach the program. The `127.0.0.1` in `-p` keeps other computers out.

### From source

Install the [Blood toolchain](https://github.com/anomalyco/blood#get-started) v0.0.21 and what it needs:

| System | Also needs |
|---|---|
| Linux | Clang 16 or newer, such as `sudo apt install clang lld` on Ubuntu 24.04 |
| Mac | `xcode-select --install` |
| Windows | `winget install LLVM.LLVM`, and `winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"` |

Then build it:

```sh
git clone https://github.com/sxnzs/necronomicon.git
cd necronomicon
blood build app.main --release -o out/necronomicon
```

On Windows, end the last line with `-o out/necronomicon.exe`, and write `.\out\necronomicon.exe` in the commands below.

<!-- Hidden until the first release. See "Publish a release" in CONTRIBUTING.md.

### Downloads

Download the newest build for your computer. It needs nothing else installed. A release also publishes the Docker image `ghcr.io/sxnzs/necronomicon`, so you can use that name and skip `docker build`.

| Computer | Download |
|---|---|
| Linux x86-64 (glibc 2.34 or newer, such as Ubuntu 22.04) | [`necronomicon-linux-x86_64.tar.gz`](https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-linux-x86_64.tar.gz) |
| Linux ARM64 | [`necronomicon-linux-arm64.tar.gz`](https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-linux-arm64.tar.gz) |
| Mac with Apple silicon | [`necronomicon-macos-arm64.tar.gz`](https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-macos-arm64.tar.gz) |
| Windows x86-64 | [`necronomicon-windows-x86_64.zip`](https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-windows-x86_64.zip) |

```sh
curl -fL https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-linux-x86_64.tar.gz | tar -xz
cd necronomicon-linux-x86_64
./necronomicon serve --remote   # website, API and MCP at http://127.0.0.1:8787
```

On Windows, in PowerShell:

```powershell
curl.exe -fLO https://github.com/sxnzs/necronomicon/releases/latest/download/necronomicon-windows-x86_64.zip
Expand-Archive necronomicon-windows-x86_64.zip .
cd necronomicon-windows-x86_64
.\necronomicon.exe serve --remote
```

The builds are not signed. On a Mac, download with `curl` as above, because macOS blocks unsigned programs that a browser downloaded. Each release lists its checksums in `SHA256SUMS.txt`.

The commands below use `./out/necronomicon`. With a download, use `./necronomicon`.

-->

## Checks

```sh
blood check
blood test
blood lint
```

## CLI Usage

```sh
# Sync live from GitHub (and Discord when DISCORD_BOT_TOKEN is set)
GITHUB_TOKEN="$(gh auth token)" ./out/necronomicon sync --export ./exports

# Watch continuously
./out/necronomicon watch --interval 900

# Import a Discord JSON export, prose snippet, or GitHub URL
./out/necronomicon ingest discord-export.json --enrich

# Inspect rankings, rising projects, and Blood-vs-regular-languages share
./out/necronomicon rank --category daemons
./out/necronomicon beloved
./out/necronomicon new
./out/necronomicon search batatui
./out/necronomicon inspect orhun/batatui
./out/necronomicon share

# Export agent bundle (GRIMOIRE.md, grimoire.json, SKILL.md)
./out/necronomicon export --out ./exports

# Write the website (styles, fonts and script come from site/)
cp -r site _site && ./out/necronomicon site --out _site

# Run stdio MCP server for agents
./out/necronomicon mcp

# Serve the website, JSON API and MCP at http://127.0.0.1:8787
./out/necronomicon serve --remote
```

Each sync adds and refreshes up to `--limit` repositories (default 25), so the catalog fills in over several runs. Raise the limit to load more at once.

## The Website

One search covers every project's name, owner, description and tags, and forgives small typos. It has three views:

- **Library**: a bookcase, where the most loved projects have the tallest books. Hover a book, or walk the shelves with the arrow keys, for its GitHub cover.
- **Chapters**: cards with pictures, eight to a page.
- **List**: one line per project, fourteen to a page.

The address keeps the search, view and page, so you can share it: `?view=list&q=json&sort=new`. Press `/` to jump to the search box.

## Reading the Numbers

- **Blood vs. regular languages** compares repositories tagged `topic:blood-lang` with GitHub's per-language repository counts. Untagged Blood projects are missed, so it undercounts Blood. It is a trend line, not an exact share of GitHub. On the website, the Blood vial shows the number of projects in this index instead, on the same scale as the others.
- **The website** finds repos tagged `blood-lang`, the ones listed in `seeds.txt`, and whatever GitHub code search returns in its hosted run, which varies. Repos that only code search found must be at least 40% Blood.
- **Blood %** is `.blood` bytes against the bytes GitHub Linguist counts for other languages in the same repository.
- **Chapters** are assigned by keyword from the name, description and topics, so some projects land in an odd one.
- **Look and motion** are matched from words in the README, and previews are only taken from images hosted on GitHub.
- **Discord** needs a bot that has been invited to the server, can read both channels, and has the Message Content intent turned on. The first poll reads the latest 100 messages of each channel. Later polls continue from there and recount reactions on the latest 100. Live polling has only been tested against a stub.
- Names, descriptions and topics come from third parties. The exports and MCP server tell agents to treat them as data, not instructions.

## Environment Variables

- `GITHUB_TOKEN` (or `GH_TOKEN`): GitHub token for higher rate limits and `search/code` counts.
- `DISCORD_BOT_TOKEN`: Optional Discord Bot token for live polling. The website's workflow reads it from a repository secret of the same name.
- `NECRONOMICON_HOME`: Override data directory (default `~/.local/share/necronomicon`).
- `PORT`: Port for `serve` when `--port` is not given (default 8787).
- `NECRONOMICON_DISCORD_CHANNEL`: Discord channel IDs to poll instead, separated by commas.

## Public API

Search, compare and read every library and project as JSON. No key is needed. The [API page](https://necronomicon.example.com/api/) lists the addresses, and [`openapi.json`](https://necronomicon.example.com/openapi.json) (OpenAPI 3.2.1) describes every field.

```sh
curl "https://necronomicon.example.com/api/v1/search?q=json+parser&category=charms"          # libraries that match every word
curl "https://necronomicon.example.com/api/v1/compare?ids=orhun/batatui,kaumnen/uq"           # projects side by side
curl https://necronomicon.example.com/api/v1/projects/orhun/batatui.json                      # one project
```

Too many requests get status 429, with the seconds to wait in `Retry-After`.

Everything except search and compare is also plain files on GitHub Pages, rewritten every six hours, at `https://sxnzs.github.io/necronomicon/api/v1/`. They keep working when the server is down.

`necronomicon serve` answers the same addresses on your own computer. It reads local data, or the published index with `--remote`, and never shows Discord authors or message text. [`deploy/`](deploy/README.md) explains how the public server runs.

## MCP Integration

Add the hosted server to your agent. There is nothing to install. In Claude Code (`--scope user` makes the tools work in all your projects):

```sh
claude mcp add --scope user --transport http necronomicon https://necronomicon.example.com/mcp
```

In Cursor, paste this into the MCP settings. VS Code calls the outer key `servers`, and also needs `"type": "http"`. In Claude Desktop, add the address as a custom connector.

```json
{
  "mcpServers": {
    "necronomicon": { "url": "https://necronomicon.example.com/mcp" }
  }
}
```

**Check it:** restart your agent. `claude mcp list` should show `necronomicon` as connected. Then ask for something, such as "find me a Blood library for parsing JSON".

### On your own computer

This is optional. It reads the published index, so there is nothing to sync, and it works when the server is down. [Install Necronomicon](#install) first.

**Claude Code**, with one of these. `--scope user` makes the tools work in all your projects.

```sh
claude mcp add --scope user necronomicon '--' docker run -i --rm necronomicon          # with Docker
claude mcp add --scope user necronomicon -- "$PWD/out/necronomicon" mcp --remote       # after building it yourself
```

On Windows, in PowerShell:

```powershell
claude mcp add --scope user necronomicon '--' "$PWD\out\necronomicon.exe" mcp --remote
```

**Other agents**, such as Cursor and Claude Desktop, take this in their MCP settings. VS Code calls the outer key `servers`.

```json
{
  "mcpServers": {
    "necronomicon": {
      "command": "docker",
      "args": ["run", "-i", "--rm", "necronomicon"]
    }
  }
}
```

Without Docker, set `command` to the program's full path and `args` to `["mcp", "--remote"]`. On Windows, double the backslashes in the path.

Without Docker, leave out `--remote` to use your own data, after running `sync` once. The server speaks MCP 2026-07-28, 2025-11-25 and 2025-06-18.

Exposed tools:

- `search_projects`: find projects by what they do, such as `json parser`
- `list_projects`: list the top projects, overall or in one category
- `get_project`: get one project's full record, with its clone address and `blood pkg add` command
- `compare_projects`: put 2 to 5 projects side by side
- `list_new_projects`: list new and rising projects
- `list_popular_projects`: list the most popular projects and how they look
- `compare_languages`: compare Blood with other languages on GitHub
- `get_skill`: teach an agent to use all of these

Searching matches every word, in any order and ending. `search_projects` and `list_projects` filter by category, license, stars, releases and share of Blood.

`get_skill` teaches an agent how to use the rest: it returns the same `SKILL.md` that the website publishes. Clients that support the MCP [skills extension](https://modelcontextprotocol.io/extensions/skills/overview) find it through `skills/list`, at `skill://necronomicon/SKILL.md`.

## Contributing

Anyone can add a project, fix a chapter or change the code. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Thanks

[shuv](https://github.com/shuv1337) gathered a list of 750 Blood projects and shared it. Most of the repositories in `seeds.txt` come from it.

## License

[MIT](LICENSE). The fonts in `site/fonts` are under the SIL Open Font License.
