import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { type Channel, type Kind, renderE2eBlocks, renderEndpoint, type Route } from './new-endpoint.js';

const API = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK_TIMEOUT = 240_000;

// Throwaway names, so the check never touches a real use case.
const MODULE = 'reservations';
const NAME = 'zz-template-check';

interface Case {
  readonly entry: string;
  readonly kind: Kind;
  readonly channels: readonly Channel[];
  readonly route: Route;
}

const COLLECTION = '/restaurants/:restaurantId/zz-template-checks';
const CASES: readonly Case[] = [
  {
    entry: 'a command over HTTP and MCP',
    kind: 'command',
    channels: ['http', 'mcp'],
    route: { method: 'POST', path: COLLECTION },
  },
  {
    entry: 'a query over HTTP',
    kind: 'query',
    channels: ['http'],
    route: { method: 'GET', path: `${COLLECTION}/:zzId` },
  },
  { entry: 'a query over MCP', kind: 'query', channels: ['mcp'], route: { method: 'GET', path: COLLECTION } },
  { entry: 'a command with no channel', kind: 'command', channels: [], route: { method: 'POST', path: COLLECTION } },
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

describe('The endpoint templates', () => {
  describe.each(CASES)('given $entry rendered from them', ({ kind, channels, route }) => {
    describe('when the project is type checked and linted', () => {
      it(
        'should report nothing, so they need no manual fixes',
        async () => {
          const files = await renderEndpoint({ name: NAME, module: MODULE, kind, channels, method: route.method });
          const blocks = renderE2eBlocks(NAME, MODULE, route, channels);
          if (blocks.http !== undefined) {
            files.push({
              path: `src/interfaces/http/endpoints/${MODULE}/${NAME}.harness.test.ts`,
              content: harness(blocks.http, 'ZzController over HTTP'),
            });
          }
          if (blocks.mcp !== undefined) {
            files.push({
              path: `src/interfaces/mcp/tools/${MODULE}/${NAME}.harness.test.ts`,
              content: harness(blocks.mcp, 'ZzTool over MCP'),
            });
          }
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
            rmSync(join(API, 'src', 'modules', MODULE, 'application', NAME), { recursive: true, force: true });
          }
        },
        CHECK_TIMEOUT,
      );
    });
  });
});
