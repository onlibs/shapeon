---
description: Docs for AI coding assistants - llms.txt and llms-full.txt, built from the same sources as these pages.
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
