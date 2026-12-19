import { defineConfig } from 'orval';

const input = '../api/openapi.yaml';
const generated = 'src/shared/api/generated';

export default defineConfig({
  client: {
    input,
    output: {
      mode: 'tags-split',
      target: `${generated}/endpoints`,
      schemas: `${generated}/models`,
      client: 'react-query',
      httpClient: 'fetch',
      mock: { generators: [{ type: 'msw', generateEachHttpStatus: true }] },
      clean: true,
      override: {
        mutator: { path: 'src/shared/api/http-client.ts', name: 'httpClient' },
        mock: { required: true },
        // A paginated list needs the infinite hook: add each one here (checked by paginated-lists.fitness.unit.test.ts).
        operations: {
          listMyReservations: { query: { useQuery: false, useInfinite: true, useInfiniteQueryParam: 'cursor' } },
        },
      },
    },
  },
  zod: {
    input,
    output: {
      mode: 'tags-split',
      target: `${generated}/zod`,
      client: 'zod',
      fileExtension: '.zod.ts',
      clean: true,
    },
  },
});
