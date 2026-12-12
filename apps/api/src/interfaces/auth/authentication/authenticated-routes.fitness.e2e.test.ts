import { beforeAll, describe, expect, it } from 'vitest';

import { CASA_XANTAR } from '#test/fixtures/casa-xantar.js';
import { controllersOf } from '#test/support/controllers.js';
import { useTestApp } from '#test/support/e2e.js';
import { label, type ServedRoute, servedRoutes } from '#test/support/routes.js';

import { AppModule } from '../../../app.module.js';

// Fitness function: walks every served route, so a new one is checked without editing this file.

/** Adding a public route is a deliberate decision: list it here. */
const PUBLIC_ROUTES = ['GET /health'];

/** Internal to @nestjs/authentication. */
const AUTHENTICATION_METADATA = 'authentication:route';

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
