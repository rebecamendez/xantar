import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import {
  type Channel,
  type Kind,
  type ListKind,
  renderE2eBlocks,
  type RenderedFile,
  renderEndpoint,
  type Route,
} from './dev-new-endpoint.js';

const API = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK_TIMEOUT = 240_000;

// Throwaway names, so the check never touches a real use case. Each case gets its own, so all of them are
// rendered side by side and checked with one run of tsc and ESLint instead of one per case.
const MODULE = 'reservations';

interface Case {
  readonly name: string;
  readonly entry: string;
  readonly kind: Kind;
  readonly channels: readonly Channel[];
  readonly route: Route;
  readonly list?: ListKind;
}

const COLLECTION = '/restaurants/:restaurantId/zz-template-checks';
const CASES: readonly Case[] = [
  {
    name: 'zz-template-check-a',
    entry: 'a command over HTTP and MCP',
    kind: 'command',
    channels: ['http', 'mcp'],
    route: { method: 'POST', path: COLLECTION },
  },
  {
    name: 'zz-template-check-b',
    entry: 'a query over HTTP',
    kind: 'query',
    channels: ['http'],
    route: { method: 'GET', path: `${COLLECTION}/:zzId` },
  },
  {
    name: 'zz-template-check-c',
    entry: 'a query over MCP',
    kind: 'query',
    channels: ['mcp'],
    route: { method: 'GET', path: COLLECTION },
  },
  {
    name: 'zz-template-check-d',
    entry: 'a command with no channel',
    kind: 'command',
    channels: [],
    route: { method: 'POST', path: COLLECTION },
  },
  {
    name: 'zz-template-check-e',
    entry: 'a paginated list over HTTP',
    kind: 'query',
    channels: ['http'],
    route: { method: 'GET', path: COLLECTION },
    list: 'paginated',
  },
  {
    name: 'zz-template-check-f',
    entry: 'a bounded list over HTTP',
    kind: 'query',
    channels: ['http'],
    route: { method: 'GET', path: COLLECTION },
    list: 'bounded',
  },
];

/** The e2e tests are one file per controller and per tool, so the blocks are checked inside a file shaped like them. */
function harness(blocks: string, outer: string): string {
  return `import { describe, expect, it } from 'vitest';

import { ANA, CASA_XANTAR } from '#test/fixtures/casa-xantar.js';
import { userToken } from '#test/support/credentials.js';
import { useTestApp } from '#test/support/e2e.js';

const restaurantId = CASA_XANTAR.id;
const anaToken = userToken({ sub: ANA.userId, customerId: ANA.id, memberships: [{ restaurantId, role: 'customer' }] });

describe('${outer}', () => {
  const api = useTestApp();

${blocks}});
`;
}

function run(args: string[]): string {
  try {
    execFileSync('pnpm', ['exec', ...args], { cwd: API, stdio: 'pipe' });
    return '';
  } catch (error) {
    const { stdout, stderr } = error as { stdout?: Buffer; stderr?: Buffer };
    return `${args.join(' ')}\n${String(stdout)}${String(stderr)}`;
  }
}

/** Every file a case renders: the use case and its entry points, and its e2e blocks inside a harness. */
async function renderCase({ name, kind, channels, route, list }: Case): Promise<RenderedFile[]> {
  const files = await renderEndpoint({
    name,
    module: MODULE,
    kind,
    channels,
    method: route.method,
    ...(list ? { list } : {}),
  });
  const blocks = renderE2eBlocks(name, MODULE, route, channels);
  if (blocks.http !== undefined) {
    files.push({
      path: `src/interfaces/http/endpoints/${MODULE}/${name}.harness.test.ts`,
      content: harness(blocks.http, 'ZzController over HTTP'),
    });
  }
  if (blocks.mcp !== undefined) {
    files.push({
      path: `src/interfaces/mcp/tools/${MODULE}/${name}.harness.test.ts`,
      content: harness(blocks.mcp, 'ZzTool over MCP'),
    });
  }
  return files;
}

describe('The endpoint templates', () => {
  describe(`given ${CASES.map((entry) => entry.entry).join(', ')}, rendered from them`, () => {
    describe('when the project is type checked and linted', () => {
      it(
        'should report nothing, so they need no manual fixes',
        async () => {
          const files = (await Promise.all(CASES.map(renderCase))).flat();
          const paths = files.map((file) => join(API, file.path));

          try {
            for (const [index, file] of files.entries()) {
              const path = paths[index] ?? '';
              mkdirSync(dirname(path), { recursive: true });
              writeFileSync(path, file.content);
            }

            const sourceFiles = files.map((file) => file.path).filter((path) => path.endsWith('.ts'));
            expect([
              run(['tsc', '-p', 'tsconfig.json', '--noEmit']),
              run(['eslint', '--max-warnings', '0', ...sourceFiles]),
            ]).toStrictEqual(['', '']);
          } finally {
            paths.forEach((path) => {
              rmSync(path, { force: true });
            });
            CASES.forEach(({ name }) => {
              rmSync(join(API, 'src', 'modules', MODULE, 'application', name), { recursive: true, force: true });
            });
          }
        },
        CHECK_TIMEOUT,
      );
    });
  });
});
