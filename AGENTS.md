# Necronomicon Development Rules

- Pure Blood workspace (`workspace.blood` with members `core`, `net`, `app`).
- `core` has `caps: []` — zero I/O, zero network, zero FFI.
- `net` uses `pkg/http` (`http.Client`) — never shell out to `curl`. Never set a duplicate `User-Agent` header (`pkg/http` emits `User-Agent: blood`). Always send `Accept-Encoding: identity`.
- `app` holds CLI, atomic filesystem persistence (`std.sys.Fs`), and stdio MCP server (`std.sys.Stdio`).
- Offline tests use `http.Client.Stub`, `std.sys.MemFs`, and `std.sys.Stdio.Capture`.
- `core/site.blood` renders the website; `site/` holds only its styles, fonts and scripts (`scene.js` paints the hero with WebGL2, `swarm.js` moves the insects and handles input).
- `core/api_page.blood` renders the API reference from the OpenAPI description, so describe endpoints and fields there, not in the page. `site/reference.css` and `site/reference.js` style and drive it, and it must stay readable without scripts.
- The API is not public yet: `API_IS_PUBLIC` in `core/api.blood` is false until a server hosts it. Until then `/api/` shows `render_mcp_page`, which only explains MCP, and the site publishes no `openapi.json` or `/api/v1` files. Keep the API out of public text while it is false.
- Escape all third-party text with `html_escape`, and keep Discord authors and message text out of public files.
- `core/api.blood` renders every public JSON document for both the published site and `necronomicon serve`. When a field changes, change `core/openapi.blood` with it; `core/api_tests.blood` fails if they differ. Within `/api/v1`, only add fields.
- `app/serve.blood` answers only from `core.public_state`, never from raw local state.
- `render_agent_skill_md` in `core/export.blood` is the skill agents get from the website, `get_skill` and `skill://necronomicon/SKILL.md`. `core/tools.blood` holds every MCP tool's name, title and wording, for the server, that skill and the API page. When how to use a tool changes, change the skill's steps too. Keep index data out of it, so its digest stays stable.
- Never log or embed API tokens in errors or outputs.
- Verify with:
  - `blood check`
  - `blood test`
  - `blood lint`
  - `blood build app.main -o out/necronomicon`
