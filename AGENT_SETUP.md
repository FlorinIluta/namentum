# Set up Namentum (instructions for a coding agent)

You are a coding agent, and the user asked you to set up Namentum. Follow these steps in order. Install nothing else and change no other
setting. If a step fails, stop and tell the user what you saw.

Namentum is a local program that makes names from your keywords and says how each was made. You use it through a local MCP server with two
tools, `suggest_names` and `check_names`. It needs no account and no key.

## 1. Check Node.js

Run `node --version`. It must be 22.13 or newer. If it is missing or older, ask the user to install it from <https://nodejs.org> and stop here.

## 2. Download Namentum into one permanent folder

Use the folder `namentum` in the user's home folder, not the project folder and not a temporary one. Below, `<folder>` is its full path, for
example `/home/sam/namentum`, `/Users/sam/namentum` or `C:/Users/sam/namentum`.

- **It exists and has the file `namentum/app/mcp.mjs`:** keep it as it is and use it.
- **It exists with anything else in it:** do not touch it. Ask the user for another folder.
- **It does not exist:** download the repository there:

  ```bash
  git clone --depth 1 https://github.com/floriniluta/namentum "<folder>"
  ```

  Without Git, download <https://github.com/floriniluta/namentum/archive/refs/heads/main.zip>, extract it, and move the extracted folder to
  `<folder>`.

## 3. Add the server

Find the line for the agent you are. Show the user the exact command or change, say which settings file it changes, and wait for a yes. If a
server called `namentum` is already there and starts `<folder>/namentum/app/mcp.mjs`, leave it and go on.

| Agent | Command | It changes |
|---|---|---|
| Claude Code | `claude mcp add --scope user namentum -- node "<folder>/namentum/app/mcp.mjs"` | `~/.claude.json` |
| Codex, ChatGPT desktop app | `codex mcp add namentum -- node "<folder>/namentum/app/mcp.mjs"` | `~/.codex/config.toml` |
| Gemini CLI | `gemini mcp add --scope user namentum node "<folder>/namentum/app/mcp.mjs"` | `~/.gemini/settings.json` |
| Grok Build in the terminal | `grok mcp add namentum -- node "<folder>/namentum/app/mcp.mjs"` | `~/.grok/config.toml` |
| Grok Build desktop app (formerly Cursor) | add the entry below | `~/.cursor/mcp.json` |
| Another MCP client | add the entry below | its own MCP settings |

Add this entry and keep every other entry in the file:

```json
{"mcpServers": {"namentum": {"command": "node", "args": ["<folder>/namentum/app/mcp.mjs"]}}}
```

## 4. Check that it answers

If you already have the tool `suggest_names`, call it with two keywords that fit the project. Many agents load a new server only after a
restart or in a new session. Until then, this command makes one list in the same way:

```bash
node "<folder>/namentum/app/mcp.mjs" --try bread dawn
```

It must show a numbered list of names, each with a reason. The first list takes about 15 seconds.

## 5. Tell the user

- Namentum is ready, and whether a restart is needed before you can use its tools.
- **Update:** `git -C "<folder>" pull --ff-only`, then restart the agent. Without Git, download the zip file again into a new folder and replace
  the old one.
- **Remove:** remove the server `namentum` (`claude mcp remove --scope user namentum`, `codex mcp remove namentum`,
  `gemini mcp remove --scope user namentum`, `grok mcp remove namentum`, or delete its entry from the file), then delete `<folder>`.

## 6. Find a name

If the user also asked for a name, follow `<folder>/skills/name-something/SKILL.md`. Without the tools, use the command from step 4 with your own
two keywords, and say that the domains can be checked after a restart.
