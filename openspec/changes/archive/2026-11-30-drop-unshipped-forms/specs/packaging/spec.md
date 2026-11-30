## MODIFIED Requirements

### Requirement: The plugin and its server entry
The repository SHALL load as a Claude Code plugin named `askboard` that declares one stdio MCP server named `askboard`. The server entry SHALL run `scripts/askboard` through `sh`, which runs the built bundle on Node with no download (AD-19). Its `env` SHALL pass `CLAUDE_PROJECT_DIR`, and it SHALL set no per-server timeout below `collect`'s longest wait (Consistency Conventions, MCP names and plugin server entry).

#### Scenario: Loading the plugin from a checkout
- **WHEN** Claude Code starts with `--plugin-dir` pointing at a built checkout, with Node 24.22.1 or later on `PATH`
- **THEN** the server `askboard` connects, and its tools are `ask`, `update`, `collect`, `fetch` and `snapshot`, each named `mcp__plugin_askboard_askboard__<tool>`

#### Scenario: The server entry names the start script
- **WHEN** `.claude-plugin/plugin.json` is read
- **THEN** the server `askboard` has the command `sh` and the single argument `${CLAUDE_PLUGIN_ROOT}/scripts/askboard`, and names neither `bun` nor the bundle

### Requirement: One bundle on Bun and Node
The session process SHALL build as one plain JavaScript bundle that runs on Bun and on Node 24.22.1 or later, using no Bun-only API (AD-19). It is the form AskBoard ships, on Node.

#### Scenario: The same bundle on both runtimes
- **WHEN** the conformance suite runs the built bundle on Bun and on Node 24
- **THEN** it passes on both

### Requirement: The hooks file
The plugin SHALL carry `hooks/hooks.json`, declaring the `PreToolUse` hooks on AskBoard's tools and on AskUserQuestion, the `PostToolUse` hook on `ask` and the `SubagentStop` hook, each with a 5 s timeout, and the mod as the plugin's hooks module. Each hook SHALL run the start script in hook mode, `sh "${CLAUDE_PLUGIN_ROOT}/scripts/askboard" hook <event>` (AD-19).

#### Scenario: The plugin validates
- **WHEN** `claude plugin validate` runs on a built checkout
- **THEN** it reports no error for the hooks file or the mod module

#### Scenario: Loading the plugin from a checkout
- **WHEN** Claude Code starts with `--plugin-dir` pointing at a built checkout
- **THEN** the four hooks and the mod are loaded with the server `askboard`

#### Scenario: Each hook runs the start script
- **WHEN** `hooks/hooks.json` is read
- **THEN** every hook's command is the start script in hook mode for its own event, quoted, with a 5 s timeout
