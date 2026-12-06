import type { DynamicModule, INestApplication, Type } from '@nestjs/common';
import { beforeAll, describe, expect, it } from 'vitest';

import { CASA_XANTAR } from '#test/fixtures/casa-xantar.js';
import { useTestApp } from '#test/support/e2e.js';

import { AppModule } from '../../../app.module.js';

// Fitness function: walks every served route, so a new one is checked without editing this file.

/** Adding a public route is a deliberate decision: list it here. */
const PUBLIC_ROUTES = ['GET /health'];

/** `fetch` cannot send the first three, and HEAD has no body to read a code from. An `@All()` route lists them all. */
const UNCHECKABLE_METHODS = ['CONNECT', 'TRACE', 'TRACK', 'HEAD'];

/** Internal to @nestjs/authentication. */
const AUTHENTICATION_METADATA = 'authentication:route';

interface ServedRoute {
  readonly method: string;
  readonly path: string;
}

interface ExpressRouter {
  stack: { route?: { path: string; methods: Record<string, boolean> } }[];
}

function servedRoutes(app: INestApplication): ServedRoute[] {
  const express = app.getHttpAdapter().getInstance() as { router?: ExpressRouter; _router?: ExpressRouter };
  const router = express.router ?? express._router;
  if (!router) throw new Error('Cannot read the Express router');

  return router.stack
    .flatMap((layer) =>
      layer.route
        ? Object.keys(layer.route.methods).map((method) => ({
            method: method.toUpperCase(),
            path: layer.route?.path ?? '',
          }))
        : [],
    )
    .filter((route) => !UNCHECKABLE_METHODS.includes(route.method));
}

function controllersOf(module: Type | DynamicModule, seen = new Set<unknown>()): Type[] {
  const moduleClass = 'module' in module ? module.module : module;
  if (seen.has(moduleClass)) return [];
  seen.add(moduleClass);

  const read = (key: string): unknown[] => (Reflect.getMetadata(key, moduleClass) as unknown[] | undefined) ?? [];
  const dynamic = 'module' in module ? module : undefined;
  const controllers = [...read('controllers'), ...(dynamic?.controllers ?? [])] as Type[];
  const imports = [...read('imports'), ...(dynamic?.imports ?? [])].filter(
    (entry): entry is Type | DynamicModule =>
      typeof entry === 'function' || (typeof entry === 'object' && entry !== null && 'module' in entry),
  );

  return [...controllers, ...imports.flatMap((imported) => controllersOf(imported, seen))];
}

function label(route: ServedRoute): string {
  return `${route.method} ${route.path}`;
}

describe('Every HTTP route', () => {
  const api = useTestApp();
  let routes: ServedRoute[] = [];

  beforeAll(() => {
    routes = servedRoutes(api.app);
    // An empty walk would make every check below pass without checking anything.
    if (routes.length === 0) throw new Error('No routes found: the route walk is broken');
  });

  function call(route: ServedRoute): Promise<Response> {
    const path = route.path.replace(/:[A-Za-z]+/g, CASA_XANTAR.id);
    return api.request(route.method, path, route.method === 'GET' ? {} : { body: {} });
  }

  describe('given an anonymous caller', () => {
    it('should refuse every route that is not public with auth.unauthenticated (401 Unauthorized)', async () => {
      const protectedRoutes = routes.filter((route) => !PUBLIC_ROUTES.includes(label(route)));
      const answered = await Promise.all(
        protectedRoutes.map(async (route) => {
          const response = await call(route);
          const { code } = (await response.json()) as { code?: string };
          return { route, outcome: `${String(response.status)} ${code ?? 'no code'}` };
        }),
      );

      expect(
        answered
          .filter(({ outcome }) => outcome !== '401 auth.unauthenticated')
          .map(({ route, outcome }) => `${label(route)} → ${outcome}`),
      ).toStrictEqual([]);
    });

    it('should let them reach the public routes', async () => {
      const publicRoutes = routes.filter((route) => PUBLIC_ROUTES.includes(label(route)));
      const answered = await Promise.all(
        publicRoutes.map(async (route) => ({ route, status: (await call(route)).status })),
      );

      expect(answered.filter(({ status }) => status === 401).map(({ route }) => label(route))).toStrictEqual([]);
    });
  });

  describe('given the list of public routes', () => {
    it('should name only routes the app serves', () => {
      const served = routes.map(label);

      expect(PUBLIC_ROUTES.filter((route) => !served.includes(route))).toStrictEqual([]);
    });
  });

  describe('given every controller', () => {
    it('should declare who may authenticate, with @Authenticate or @Public', () => {
      const controllers = controllersOf(AppModule);
      expect(controllers.length).toBeGreaterThan(0);

      const undeclared = controllers.filter(
        (controller) => Reflect.getMetadata(AUTHENTICATION_METADATA, controller) === undefined,
      );

      expect(undeclared.map((controller) => controller.name)).toStrictEqual([]);
    });
  });
});
