import type { INestApplication } from '@nestjs/common';

/** `fetch` cannot send the first three, and HEAD has no body to read a code from. An `@All()` route lists them all. */
const UNCHECKABLE_METHODS = ['CONNECT', 'TRACE', 'TRACK', 'HEAD'];

export interface ServedRoute {
  readonly method: string;
  readonly path: string;
}

interface ExpressRouter {
  stack: { route?: { path: string; methods: Record<string, boolean> } }[];
}

export function servedRoutes(app: INestApplication): ServedRoute[] {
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

export function label(route: ServedRoute): string {
  return `${route.method} ${route.path}`;
}
