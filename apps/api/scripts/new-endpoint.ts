/** Writes the new files of an endpoint from scripts/templates/endpoint, and prints the e2e blocks to paste. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { format, resolveConfig } from 'prettier';

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const API = join(SCRIPTS, '..');

export type Channel = 'http' | 'mcp';

interface Target {
  /** The channel it belongs to. A target with none is always written. */
  readonly channel?: Channel;
  readonly template: string;
  readonly path: (name: string, module: string) => string;
}

const TARGETS: readonly Target[] = [
  { template: 'command.ts', path: (n, m) => `src/modules/${m}/application/${n}/${n}.command.ts` },
  { template: 'use-case.ts', path: (n, m) => `src/modules/${m}/application/${n}/${n}.use-case.ts` },
  { template: 'use-case.unit.test.ts', path: (n, m) => `src/modules/${m}/application/${n}/${n}.use-case.unit.test.ts` },
  { template: 'use-case.md', path: (n, m) => `src/modules/${m}/application/${n}/${n}.use-case.md` },
  {
    channel: 'http',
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

export async function renderEndpoint(
  name: string,
  module: string,
  channels: readonly Channel[],
): Promise<RenderedFile[]> {
  const values = { ...namesOf(name, module), entryPoints: entryPointsOf(name, channels) };

  return Promise.all(
    TARGETS.filter(({ channel }) => !channel || channels.includes(channel)).map(async ({ template, path }) => {
      const filepath = join(API, path(name, module));
      const content = fill(template, readTemplate(template), values);
      return {
        path: path(name, module),
        content: await format(content, { ...(await resolveConfig(filepath)), filepath }),
      };
    }),
  );
}

/** What the use case's doc says about how it is reached. */
function entryPointsOf(name: string, channels: readonly Channel[]): string {
  const points = [
    ...(channels.includes('mcp') ? [`the MCP tool \`${name.replaceAll('-', '_')}\``] : []),
    ...(channels.includes('http') ? ['its HTTP endpoint'] : []),
  ];
  return points.length > 0 ? points.join(' and ') : 'none: only other modules call it';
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
    requestOptions: route.method === 'GET' ? '{ token: anaToken }' : '{ body: {}, token: anaToken }',
    status: String(status),
    statusText: STATUS_TEXT[status] ?? '',
  };
  return Object.fromEntries(
    channels.map((channel) => [channel, fill(`${channel}-e2e.ts`, readTemplate(`${channel}-e2e.ts`), values)]),
  );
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
      channels: { type: 'string' },
      method: { type: 'string' },
      path: { type: 'string' },
    },
  });
  if (!values.module || !values.name || !values.channels) {
    throw new Error(
      'Usage: pnpm dev:new-endpoint --module <module> --name <kebab-name> --channels <http|mcp|http,mcp|internal> [--method POST --path /restaurants/:restaurantId/...]',
    );
  }
  const channels = parseChannels(values.channels);
  if (channels.includes('http') && (!values.method || !values.path)) {
    throw new Error('--method and --path are needed with the http channel');
  }

  const files = await renderEndpoint(values.name, values.module, channels);
  const existing = files.filter((file) => existsSync(join(API, file.path)));
  if (existing.length > 0) throw new Error(`Already exists: ${existing.map((file) => file.path).join(', ')}`);

  for (const file of files) {
    mkdirSync(dirname(join(API, file.path)), { recursive: true });
    writeFileSync(join(API, file.path), file.content);
    console.log(`created ${file.path}`);
  }

  const route = { method: (values.method ?? 'POST').toUpperCase(), path: values.path ?? '' };
  for (const [channel, block] of Object.entries(renderE2eBlocks(values.name, values.module, route, channels))) {
    console.log(`\nPaste into the e2e test of the ${channel === 'http' ? 'controller' : 'tool'}:\n\n${block}`);
  }
}
