/**
 * An MCP server over stdio: JSON-RPC 2.0, one message per line. It answers from the docs that
 * this package carries, with three tools: the pages, one page, and a search. It reads nothing
 * else and sends nothing anywhere.
 */
import { readFileSync } from 'node:fs'
import { type Framework, findPage, forFramework, type Page, readPages, search } from './docs'

const name = '@shapeon/mcp'
const versions = ['2025-06-18', '2025-03-26', '2024-11-05']

/** Longer messages are not read: a request is a few hundred characters. */
const maxLine = 1_000_000
/** What one answer gives at most, so that it fits an assistant's context. */
const maxAnswer = 60_000

const tools = [
  {
    name: 'shapeon_pages',
    description:
      'Every page of the Shapeon docs: the guide and each component, with its path for shapeon_page.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'shapeon_page',
    description:
      'One page of the Shapeon docs as Markdown: a component (select, combobox, date-picker…) with its examples and props tables, or a guide (forms, texts, kit…).',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description: 'The page: `select`, `components/select` or `guide/forms`.',
        },
        framework: {
          type: 'string',
          enum: ['react', 'vue'],
          description: 'Only the examples of this framework.',
        },
      },
      required: ['name'],
      additionalProperties: false,
    },
  },
  {
    name: 'shapeon_search',
    description:
      'The sections of the Shapeon docs that answer a question best, such as "required select in a form" or "dates in Uzbek".',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'A few words.' } },
      required: ['query'],
      additionalProperties: false,
    },
  },
]

type Id = string | number | null
interface Request {
  jsonrpc: '2.0'
  id?: Id
  method: string
  params?: unknown
}

const text = (value: string, isError = false) => ({
  content: [
    {
      type: 'text',
      text:
        value.length > maxAnswer
          ? `${value.slice(0, maxAnswer)}\n\n[Cut at ${maxAnswer} characters.]`
          : value,
    },
  ],
  ...(isError && { isError: true }),
})

const record = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}

/** A string argument, or the reason it is none. */
function stringOf(args: Record<string, unknown>, key: string, longest: number): string | Error {
  const value = args[key]
  if (typeof value !== 'string' || value.trim() === '') return new Error(`\`${key}\` is a text.`)
  if (value.length > longest) return new Error(`\`${key}\` is at most ${longest} characters.`)
  return value
}

function call(pages: readonly Page[], tool: string, args: Record<string, unknown>) {
  if (tool === 'shapeon_pages') {
    return text(pages.map((page) => `- ${page.title}: ${page.path}`).join('\n'))
  }
  if (tool === 'shapeon_page') {
    const wanted = stringOf(args, 'name', 100)
    if (wanted instanceof Error) return text(wanted.message, true)
    const framework = args.framework
    if (framework !== undefined && framework !== 'react' && framework !== 'vue')
      return text('`framework` is `react` or `vue`.', true)
    const page = findPage(pages, wanted)
    if (!page) return text(`No page "${wanted}". shapeon_pages lists them.`, true)
    return text(
      `Source: ${page.url}\n\n${forFramework(page.text, framework as Framework | undefined)}`,
    )
  }
  if (tool === 'shapeon_search') {
    const query = stringOf(args, 'query', 200)
    if (query instanceof Error) return text(query.message, true)
    const found = search(pages, query)
    if (found.length === 0) return text(`Nothing about "${query}". shapeon_pages lists the pages.`)
    return text(
      found
        .map((item) => `Source: ${item.page.url} (${item.heading})\n\n${item.text}`)
        .join('\n\n---\n\n'),
    )
  }
  return undefined
}

/** The answer to one message, or nothing for a notification. */
export function handle(message: unknown, pages: readonly Page[]): object | undefined {
  const request = record(message) as Partial<Request>
  const id = (request.id ?? null) as Id
  const reply = (result: object) => ({ jsonrpc: '2.0', id, result })
  const fail = (code: number, text: string) => ({
    jsonrpc: '2.0',
    id,
    error: { code, message: text },
  })
  if (request.jsonrpc !== '2.0' || typeof request.method !== 'string')
    return fail(-32600, 'Not a JSON-RPC 2.0 request.')
  // A notification asks for no answer.
  if (request.id === undefined) return undefined
  const params = record(request.params)
  switch (request.method) {
    case 'initialize': {
      const asked = params.protocolVersion
      return reply({
        protocolVersion:
          typeof asked === 'string' && versions.includes(asked) ? asked : versions[0],
        capabilities: { tools: {} },
        serverInfo: { name, version: version() },
        instructions:
          'Shapeon is a headless UI library for React and Vue. Read a component page before writing code with it; search for anything else.',
      })
    }
    case 'ping':
      return reply({})
    case 'tools/list':
      return reply({ tools })
    case 'tools/call': {
      const tool = params.name
      if (typeof tool !== 'string') return fail(-32602, 'The tool needs a name.')
      const result = call(pages, tool, record(params.arguments))
      return result ? reply(result) : fail(-32602, `No tool "${tool.slice(0, 50)}".`)
    }
    default:
      return fail(-32601, `No method "${request.method.slice(0, 50)}".`)
  }
}

function version(): string {
  try {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    return typeof pkg.version === 'string' ? pkg.version : '0.0.0'
  } catch {
    return '0.0.0'
  }
}

/** Reads requests from stdin and writes the answers to stdout; anything else goes to stderr. */
export function main(): void {
  const pages = readPages(readFileSync(new URL('../data/llms-full.txt', import.meta.url), 'utf8'))
  const send = (answer: object) => process.stdout.write(`${JSON.stringify(answer)}\n`)
  const answer = (line: string) => {
    if (line.trim() === '') return
    let message: unknown
    try {
      message = JSON.parse(line)
    } catch {
      send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Not JSON.' } })
      return
    }
    const reply = handle(message, pages)
    if (reply) send(reply)
  }
  // Lines are cut here, not by readline, so that a line with no end cannot fill the memory:
  // past `maxLine`, the rest of it is dropped up to its end.
  let buffer = ''
  let dropping = false
  process.stdin.setEncoding('utf8')
  process.stdin.on('data', (chunk: string) => {
    let rest = chunk
    for (let end = rest.indexOf('\n'); end >= 0; end = rest.indexOf('\n')) {
      const piece = rest.slice(0, end)
      rest = rest.slice(end + 1)
      if (dropping) {
        dropping = false
        continue
      }
      answer((buffer + piece).replace(/\r$/, ''))
      buffer = ''
    }
    if (dropping) return
    buffer += rest
    if (buffer.length > maxLine) {
      buffer = ''
      dropping = true
      send({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'The message is too long.' },
      })
    }
  })
  process.stdin.on('end', () => {
    if (!dropping) answer(buffer)
    process.exit(0)
  })
}
