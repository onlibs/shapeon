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

## Coming later

An MCP server (`@shapeon/mcp`) that answers questions about components, props and examples is planned before 1.0. See the [roadmap](/roadmap).
