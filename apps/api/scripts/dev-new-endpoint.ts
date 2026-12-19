/** Writes the new files of an endpoint from scripts/templates/endpoint, and prints the e2e blocks to paste. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { format, resolveConfig } from 'prettier';

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const API = join(SCRIPTS, '..');

export type Channel = 'http' | 'mcp';
export type Kind = 'command' | 'query';
/** A list is paginated by cursor, or bounded by the business: it is decided, never left out. */
export type ListKind = 'paginated' | 'bounded';

interface Target {
  /** The channel it belongs to. A target with none is always written. */
  readonly channel?: Channel;
  /** A read has no body, so it has no request DTO over HTTP, unless it is paginated: then it has its query. */
  readonly unlessRead?: boolean;
  readonly template: string;
  readonly path: (name: string, module: string, kind: Kind) => string;
}

const TARGETS: readonly Target[] = [
  { template: 'input.ts', path: (n, m, k) => `src/modules/${m}/application/${n}/${n}.${k}.ts` },
  { template: 'use-case.ts', path: (n, m) => `src/modules/${m}/application/${n}/${n}.use-case.ts` },
  { template: 'use-case.unit.test.ts', path: (n, m) => `src/modules/${m}/application/${n}/${n}.use-case.unit.test.ts` },
  { template: 'use-case.md', path: (n, m) => `src/modules/${m}/application/${n}/${n}.use-case.md` },
  {
    channel: 'http',
    unlessRead: true,
    template: 'http-request.ts',
    path: (n, m) => `src/interfaces/http/endpoints/${m}/dtos/${n}.request.ts`,
  },
  {
    channel: 'http',
    template: 'http-response.ts',
    path: (n, m) => `src/interfaces/http/endpoints/${m}/dtos/${n}.response.ts`,
  },
  { channel: 'mcp', template: 'mcp-request.ts', path: (n, m) => `src/interfaces/mcp/tools/${m}/dtos/${n}.request.ts` },
  {
    channel: 'mcp',
    template: 'mcp-response.ts',
    path: (n, m) => `src/interfaces/mcp/tools/${m}/dtos/${n}.response.ts`,
  },
];

export interface RenderedFile {
  readonly path: string;
  readonly content: string;
}

export interface Route {
  readonly method: string;
  readonly path: string;
}

const EXAMPLE_ID = '01900000-0000-7000-8000-000000000a01';

const STATUS_TEXT: Record<number, string> = { 200: 'OK', 201: 'Created', 204: 'No Content' };

function namesOf(name: string, module: string): Record<string, string> {
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(name))
    throw new Error('--name must be kebab-case, such as cancel-reservation');
  if (!/^[a-z][a-z0-9-]*$/.test(module)) throw new Error('--module must be a module folder, such as reservations');

  const words = name.split('-');
  return {
    kebab: name,
    module,
    snake: words.join('_'),
    Pascal: words.map(capitalize).join(''),
    camel: words.map((word, index) => (index === 0 ? word : capitalize(word))).join(''),
    Title: capitalize(words.join(' ')),
  };
}

function fill(template: string, source: string, values: Record<string, string>): string {
  return source.replaceAll(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`Unknown placeholder {{${key}}} in ${template}`);
    return value;
  });
}

function readTemplate(template: string): string {
  return readFileSync(join(SCRIPTS, 'templates', 'endpoint', `${template}.tpl`), 'utf8');
}

export interface EndpointOptions {
  readonly name: string;
  readonly module: string;
  readonly kind: Kind;
  readonly channels: readonly Channel[];
  readonly method?: string;
  readonly list?: ListKind;
}

export async function renderEndpoint({
  name,
  module,
  kind,
  channels,
  method,
  list,
}: EndpointOptions): Promise<RenderedFile[]> {
  if (list && (kind !== 'query' || !channels.includes('http'))) {
    throw new Error('--list is for a query over HTTP: a list is a read');
  }
  const values = {
    ...namesOf(name, module),
    kind,
    Kind: capitalize(kind),
    entryPoints: entryPointsOf(name, channels),
    ...listValues(list),
  };
  const isRead = method?.toUpperCase() === 'GET';
  const targets = TARGETS.filter(
    ({ channel, unlessRead }) =>
      (!channel || channels.includes(channel)) && !(unlessRead && isRead && list !== 'paginated'),
  );

  return Promise.all(
    targets.map(async ({ template: base, path }) => {
      const template = base === 'http-request.ts' && list === 'paginated' ? 'http-page-request.ts' : base;
      const filepath = join(API, path(name, module, kind));
      const content = fill(template, readTemplate(template), values);
      return {
        path: path(name, module, kind),
        content: await format(content, { ...(await resolveConfig(filepath)), filepath }),
      };
    }),
  );
}

const PAGINATION_ADR = '../../../../../../../docs/adrs/0005-paginate-lists-that-can-grow.md';

/** The pieces of the templates that a list adds: empty for what is not one. */
function listValues(list: ListKind | undefined): Record<string, string> {
  const none = {
    pageQueryFields: '',
    pageResultFields: '',
    pageResult: '',
    pageQueryLiteral: '',
    pageResponseImport: '',
    pageResponseSpread: '',
    pageResponseMap: '',
    listNote: '',
  };
  if (list === 'bounded') {
    return {
      ...none,
      listNote:
        '- **Pagination:** none, because the business bounds it. Say how, and declare it in `BOUNDED_LISTS` of `list-pagination.fitness.e2e.test.ts` with that reason.\n',
    };
  }
  if (list === 'paginated') {
    return {
      pageQueryFields: '\n  readonly limit: number;\n  readonly cursor: string | null;',
      pageResultFields: '\n  readonly nextCursor: string | null;',
      pageResult: ', nextCursor: null',
      pageQueryLiteral: ', limit: 20, cursor: null',
      pageResponseImport: "import { pageResponseShape } from '#interfaces/http/pagination/page.response.js';\n",
      pageResponseSpread: ', ...pageResponseShape',
      pageResponseMap: ', nextCursor: result.nextCursor',
      listNote: `- **Pagination:** by cursor, see [ADR 0005 Paginate lists that can grow](${PAGINATION_ADR}). The repository filters, orders and takes \`limit + 1\` rows.\n`,
    };
  }
  return none;
}

/** What the use case's doc says about how it is reached. */
function entryPointsOf(name: string, channels: readonly Channel[]): string {
  const points = [
    ...(channels.includes('mcp') ? [`the MCP tool \`${name.replaceAll('-', '_')}\``] : []),
    ...(channels.includes('http') ? ['its HTTP endpoint'] : []),
  ];
  return points.length > 0 ? points.join(' and ') : 'none: only other modules call it';
}

/** The path parameters the e2e test does not already have: only `restaurantId` is in every one. */
function pathParamsOf(path: string): string[] {
  return [...path.matchAll(/:(\w+)/g)].map((match) => match[1] ?? '').filter((param) => param !== 'restaurantId');
}

/** The blocks to paste inside the e2e test of each channel's controller or tool, which already exist. */
export function renderE2eBlocks(
  name: string,
  module: string,
  route: Route,
  channels: readonly Channel[],
): Partial<Record<Channel, string>> {
  const status = route.method === 'POST' ? 201 : 200;
  const values = {
    ...namesOf(name, module),
    method: route.method,
    path: route.path,
    pathTemplate: route.path.replaceAll(/:(\w+)/g, '${$1}'),
    pathParams: pathParamsOf(route.path)
      .map((param) => `const ${param} = '${EXAMPLE_ID}';`)
      .join('\n    '),
    requestOptions: route.method === 'GET' ? '{ token: anaToken }' : '{ body: {}, token: anaToken }',
    status: String(status),
    statusText: STATUS_TEXT[status] ?? '',
  };
  return Object.fromEntries(
    channels.map((channel) => [channel, fill(`${channel}-e2e.ts`, readTemplate(`${channel}-e2e.ts`), values)]),
  );
}

export function parseKind(value: string): Kind {
  if (value !== 'command' && value !== 'query') throw new Error('--kind must be command or query');
  return value;
}

export function parseList(value: string): ListKind {
  if (value !== 'paginated' && value !== 'bounded') throw new Error('--list must be paginated or bounded');
  return value;
}

export function parseChannels(value: string): Channel[] {
  if (value === 'internal') return [];
  const channels = value.split(',').map((channel) => channel.trim());
  const valid = channels.filter((channel): channel is Channel => channel === 'http' || channel === 'mcp');
  if (valid.length !== channels.length || new Set(valid).size !== valid.length) {
    throw new Error('--channels must be http, mcp, http,mcp or internal');
  }
  return valid;
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      module: { type: 'string' },
      name: { type: 'string' },
      kind: { type: 'string' },
      channels: { type: 'string' },
      method: { type: 'string' },
      path: { type: 'string' },
      list: { type: 'string' },
    },
  });
  if (!values.module || !values.name || !values.kind || !values.channels) {
    throw new Error(
      'Usage: pnpm dev:new-endpoint --module <module> --name <kebab-name> --kind <command|query> --channels <http|mcp|http,mcp|internal> [--method POST --path /restaurants/:restaurantId/...] [--list <paginated|bounded>, for a list]',
    );
  }
  const kind = parseKind(values.kind);
  const channels = parseChannels(values.channels);
  if (channels.includes('http') && (!values.method || !values.path)) {
    throw new Error('--method and --path are needed with the http channel');
  }

  const files = await renderEndpoint({
    name: values.name,
    module: values.module,
    kind,
    channels,
    ...(values.method ? { method: values.method } : {}),
    ...(values.list ? { list: parseList(values.list) } : {}),
  });
  const existing = files.filter((file) => existsSync(join(API, file.path)));
  if (existing.length > 0) throw new Error(`Already exists: ${existing.map((file) => file.path).join(', ')}`);

  for (const file of files) {
    mkdirSync(dirname(join(API, file.path)), { recursive: true });
    writeFileSync(join(API, file.path), file.content);
    console.log(`created ${file.path}`);
  }

  if (values.list === 'paginated') {
    console.log(
      '\nA paginated list also needs: @Query({ schema }) and a 400 in @ApiProblemResponses in the controller, a keyset query in the repository, and the nextCursor in the response.',
    );
  }

  const route = { method: (values.method ?? 'POST').toUpperCase(), path: values.path ?? '' };
  for (const [channel, block] of Object.entries(renderE2eBlocks(values.name, values.module, route, channels))) {
    console.log(`\nPaste into the e2e test of the ${channel === 'http' ? 'controller' : 'tool'}:\n\n${block}`);
  }
}
