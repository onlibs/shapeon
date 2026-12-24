---
description: Docs for AI coding assistants - llms.txt and llms-full.txt, the MCP server, and a skill with the rules of Shapeon, as a Claude Code plugin or for any assistant.
---

# Working with AI

An AI coding assistant writes better Shapeon code when it reads these docs instead of guessing from other libraries. Two files are made for that, and both are built from the same sources as these pages on every release, so they never fall behind.

| File | What it has |
|---|---|
| [`/llms.txt`](/llms.txt) | Every page with a one-line summary ([llmstxt.org](https://llmstxt.org)). |
| [`/llms-full.txt`](/llms-full.txt) | Every page in one Markdown file: the guide, each component, its examples and its props tables. |

Give the assistant the address of `llms-full.txt`, or add it to its context, and ask it to follow it.

## A prompt that works

> Use Shapeon (`@shapeon/react`) for UI components. Read https://shapeon.onlibs.dev/llms-full.txt first. Import each component from its own entry point, such as `@shapeon/react/select`. Give every control a `name` so the form sends it, and a `label` or a `Field`.

## An MCP server

`@shapeon/mcp` answers an assistant from the docs of its own version, without the network: it carries the same `llms-full.txt`, cut into pages and sections. An assistant that speaks [MCP](https://modelcontextprotocol.io) asks it as it works, instead of reading the whole file.

| Tool | What it gives |
|---|---|
| `shapeon_pages` | Every page: the guide and each component, with its path. |
| `shapeon_page` | One page as Markdown, such as `select` or `guide/forms`; with `framework: "react"` or `"vue"`, only the examples of that one. |
| `shapeon_search` | The sections that answer a few words best, such as `required select in a form`. |

Claude Code:

```sh
claude mcp add shapeon -- npx -y @shapeon/mcp
```

Any other assistant that takes MCP servers (Cursor, VS Code, Windsurf…), in its settings:

```json
{
  "mcpServers": {
    "shapeon": { "command": "npx", "args": ["-y", "@shapeon/mcp"] }
  }
}
```

The server reads only the docs it carries and sends nothing anywhere.

With the [plugin](#claude-code-the-plugin) below, Claude Code gets this server together with the skill: there is no need to add it as well.

## A skill

The docs and the server tell an assistant what Shapeon has. The skill tells it how to write Shapeon code: look a component up before using it, import it from its own entry point, give every control a `name` and a label, keep a value in `value` and `onValueChange`, and style the parts through `data-shapeon`. It is one file, [`skills/shapeon/SKILL.md`](https://github.com/onlibs/shapeon/blob/main/skills/shapeon/SKILL.md), in the open [Agent Skills](https://agentskills.io) format. An assistant keeps only its one-line description in mind, and reads the rest when it works with Shapeon.

The branch `main` always has the skill of the newest release on npm.

### Claude Code: the plugin

The plugin brings the skill and the MCP server in one step. It runs the server of its own release, so the skill and the docs it reads always match. In Claude Code:

```sh
/plugin marketplace add onlibs/shapeon
/plugin install shapeon@shapeon
```

Or from a terminal:

```sh
claude plugin marketplace add onlibs/shapeon
claude plugin install shapeon@shapeon
```

After a new release, `claude plugin marketplace update shapeon` and then `claude plugin update shapeon@shapeon` bring its skill.

### Any assistant: the `skills` tool

[`skills`](https://github.com/vercel-labs/skills) finds the skill in this repository and puts it where your assistant reads skills, for Claude Code, Codex, Cursor and many others:

```sh
npx skills add onlibs/shapeon
```

`-a claude-code` picks one assistant. The tool sends anonymous usage data to its makers; `DISABLE_TELEMETRY=1` before the command turns that off.

### By hand

Copy the file into the folder your assistant reads skills from:

| Assistant | Folder in your project |
|---|---|
| Claude Code | `.claude/skills/shapeon/` |
| Codex, Gemini CLI, GitHub Copilot | `.agents/skills/shapeon/` |

```sh
mkdir -p .claude/skills/shapeon
curl -fsSL https://raw.githubusercontent.com/onlibs/shapeon/main/skills/shapeon/SKILL.md \
  -o .claude/skills/shapeon/SKILL.md
```

A copy by hand does not update itself: copy it again after you update Shapeon.
