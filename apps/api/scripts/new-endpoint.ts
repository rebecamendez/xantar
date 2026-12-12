/** Writes the new files of an endpoint from scripts/templates/endpoint, and prints the e2e blocks to paste. */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

import { format, resolveConfig } from 'prettier';

const SCRIPTS = dirname(fileURLToPath(import.meta.url));
const API = join(SCRIPTS, '..');

interface Target {
  readonly template: string;
  readonly path: (name: string, module: string) => string;
}

const TARGETS: readonly Target[] = [
  { template: 'command.ts', path: (n, m) => `src/modules/${m}/application/${n}/${n}.command.ts` },
  { template: 'use-case.ts', path: (n, m) => `src/modules/${m}/application/${n}/${n}.use-case.ts` },
  { template: 'use-case.unit.test.ts', path: (n, m) => `src/modules/${m}/application/${n}/${n}.use-case.unit.test.ts` },
  { template: 'use-case.md', path: (n, m) => `src/modules/${m}/application/${n}/${n}.use-case.md` },
  { template: 'http-request.ts', path: (n, m) => `src/interfaces/http/endpoints/${m}/dtos/${n}.request.ts` },
  { template: 'http-response.ts', path: (n, m) => `src/interfaces/http/endpoints/${m}/dtos/${n}.response.ts` },
  { template: 'mcp-request.ts', path: (n, m) => `src/interfaces/mcp/tools/${m}/dtos/${n}.request.ts` },
  { template: 'mcp-response.ts', path: (n, m) => `src/interfaces/mcp/tools/${m}/dtos/${n}.response.ts` },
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

export async function renderEndpoint(name: string, module: string): Promise<RenderedFile[]> {
  const values = namesOf(name, module);

  return Promise.all(
    TARGETS.map(async ({ template, path }) => {
      const filepath = join(API, path(name, module));
      const content = fill(template, readTemplate(template), values);
      return {
        path: path(name, module),
        content: await format(content, { ...(await resolveConfig(filepath)), filepath }),
      };
    }),
  );
}

/** The blocks to paste inside the e2e test of the controller and of the tool, which already exist. */
export function renderE2eBlocks(name: string, module: string, route: Route): { http: string; mcp: string } {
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
  return {
    http: fill('http-e2e.ts', readTemplate('http-e2e.ts'), values),
    mcp: fill('mcp-e2e.ts', readTemplate('mcp-e2e.ts'), values),
  };
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      module: { type: 'string' },
      name: { type: 'string' },
      method: { type: 'string' },
      path: { type: 'string' },
    },
  });
  if (!values.module || !values.name) {
    throw new Error(
      'Usage: pnpm dev:new-endpoint --module <module> --name <kebab-name> [--method POST --path /restaurants/:restaurantId/...]',
    );
  }

  const files = await renderEndpoint(values.name, values.module);
  const existing = files.filter((file) => existsSync(join(API, file.path)));
  if (existing.length > 0) throw new Error(`Already exists: ${existing.map((file) => file.path).join(', ')}`);

  for (const file of files) {
    mkdirSync(dirname(join(API, file.path)), { recursive: true });
    writeFileSync(join(API, file.path), file.content);
    console.log(`created ${file.path}`);
  }

  if (values.method && values.path) {
    const blocks = renderE2eBlocks(values.name, values.module, {
      method: values.method.toUpperCase(),
      path: values.path,
    });
    console.log(`\nPaste into the e2e test of the controller:\n\n${blocks.http}`);
    console.log(`\nPaste into the e2e test of the tool:\n\n${blocks.mcp}`);
  } else {
    console.log('\nPass --method and --path to also print the e2e blocks.');
  }
}
