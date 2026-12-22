# @shapeon/mcp

An [MCP](https://modelcontextprotocol.io) server that answers AI assistants about [Shapeon](https://shapeon.onlibs.dev): its components, props and examples, from the docs of its own version, without the network.

```sh
claude mcp add shapeon -- npx -y @shapeon/mcp
```

Other assistants: `{ "command": "npx", "args": ["-y", "@shapeon/mcp"] }` in their MCP settings.

Tools: `shapeon_pages` (every page), `shapeon_page` (one page as Markdown, optionally for `react` or `vue` only) and `shapeon_search` (the sections that answer a few words best). See [Working with AI](https://shapeon.onlibs.dev/guide/ai).
