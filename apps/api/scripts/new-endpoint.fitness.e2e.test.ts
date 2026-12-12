import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { renderE2eBlocks, renderEndpoint } from './new-endpoint.js';

const API = join(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK_TIMEOUT = 240_000;

// Throwaway names, so the check never touches a real use case.
const MODULE = 'reservations';
const NAME = 'zz-template-check';

const ROUTE = { method: 'POST', path: '/restaurants/:restaurantId/zz-template-checks' };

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
  describe('given a new use case rendered from them', () => {
    describe('when the project is type checked and linted', () => {
      it(
        'should report nothing, so they need no manual fixes',
        async () => {
          const files = await renderEndpoint(NAME, MODULE);
          const blocks = renderE2eBlocks(NAME, MODULE, ROUTE);
          files.push(
            {
              path: `src/interfaces/http/endpoints/${MODULE}/${NAME}.e2e.harness.ts`,
              content: harness(blocks.http, 'ZzController over HTTP'),
            },
            {
              path: `src/interfaces/mcp/tools/${MODULE}/${NAME}.e2e.harness.ts`,
              content: harness(blocks.mcp, 'ZzTool over MCP'),
            },
          );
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
